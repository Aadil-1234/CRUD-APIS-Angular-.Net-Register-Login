using LibraryApi.Data;
using LibraryApi.Interfaces;
using LibraryApi.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryApi.Repositories;

public class ClientRepository : IClientRepository
{
    private readonly AppDbContext _context;

    public ClientRepository(AppDbContext context)
    {
        _context = context;
    }

    // 1. Read All Clients
    public async Task<IEnumerable<Client>> GetAllAsync()
    {
        return await _context.Clients.ToListAsync();
    }

    // 2. Read Paginated Clients with Server-Side Search and Sort Logic
    public async Task<PaginatedResult<Client>> GetPaginatedAsync(string? search, string? sortBy, int page, int pageSize)
    {
        var query = _context.Clients.AsQueryable();

        // Robust Case-Insensitive PostgreSQL Search Logic
        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchLower = search.Trim();
            query = query.Where(c => EF.Functions.ILike(c.ClientName, $"%{searchLower}%") || 
                                     EF.Functions.ILike(c.Department, $"%{searchLower}%") ||
                                     EF.Functions.ILike(c.Email, $"%{searchLower}%"));
        }

        // Sorting Switch Matrix
        query = (sortBy?.ToLower()) switch
        {
            "name-az" => query.OrderBy(c => c.ClientName.ToLower()),
            "name-za" => query.OrderByDescending(c => c.ClientName.ToLower()),
            "dept-az" => query.OrderBy(c => c.Department.ToLower()),
            "dept-za" => query.OrderByDescending(c => c.Department.ToLower()),
            _ => query.OrderBy(c => c.ClientId) // Default Fallback: ClientId Sort
        };

        var totalCount = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalCount / (double)pageSize);
        
        // Bounds Validation
        if (page < 1) page = 1;
        if (totalPages > 0 && page > totalPages) page = totalPages;

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PaginatedResult<Client>
        {
            Items = items,
            TotalCount = totalCount,
            TotalPages = totalPages,
            CurrentPage = page,
            PageSize = pageSize
        };
    }

    // 3. Find Individual Client By Id
    public async Task<Client?> GetByIdAsync(int id)
    {
        return await _context.Clients.FindAsync(id);
    }

    // 4. Create Client
    public async Task<Client> AddAsync(Client client)
    {
        await _context.Clients.AddAsync(client);
        await _context.SaveChangesAsync();
        return client;
    }

    // 5. Update Existing Client
    public async Task UpdateAsync(Client client)
    {
        _context.Entry(client).State = EntityState.Modified;
        await _context.SaveChangesAsync();
    }

    // 6. Delete Single Client Entry
    public async Task DeleteAsync(int id)
    {
        var client = await _context.Clients.FindAsync(id);
        if (client != null)
        {
            _context.Clients.Remove(client);
            await _context.SaveChangesAsync();
        }
    }

    // 7. NEW: Permanent Bulk Purge Routine for Selected Entries
    public async Task<int> DeleteBulkAsync(List<int> ids)
    {
        if (ids == null || !ids.Any()) return 0;

        // Directly submits "DELETE FROM ... WHERE ... IN (...)" to PostgreSQL bypassing EF change tracking
        var affectedRows = await _context.Clients
            .Where(c => ids.Contains(c.ClientId))
            .ExecuteDeleteAsync(); 

        return affectedRows;
    }
}