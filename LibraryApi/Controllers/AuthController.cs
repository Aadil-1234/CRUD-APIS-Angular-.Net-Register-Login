using LibraryApi.Data;
using LibraryApi.DTOs;
using LibraryApi.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace LibraryApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthController(AppDbContext context, IPasswordHasher<User> passwordHasher, IConfiguration configuration)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        if (await _context.Users.AnyAsync(u => u.Username == dto.Username))
            return BadRequest("Username already exists.");

        // Check if user exists in Employee or Client table for linking
        var employee = await _context.Employees.FirstOrDefaultAsync(e => e.EmployeeName == dto.Name && e.Email == dto.Email);
        var client = await _context.Clients.FirstOrDefaultAsync(c => c.ClientName == dto.Name && c.Email == dto.Email);

        string role = "User"; // Default role for public registration
        if (employee != null) role = "Employee";
        else if (client != null) role = "Client";

        var user = new User
        {
            Username = dto.Username,
            Email = dto.Email,
            Role = role,
            EmployeeId = employee?.Id,
            ClientId = client?.ClientId
        };

        user.PasswordHash = _passwordHasher.HashPassword(user, dto.Password);

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Registration successful." });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Username == dto.Username);
        if (user == null) return Unauthorized("Invalid username or password.");

        var result = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, dto.Password);
        if (result == PasswordVerificationResult.Failed) return Unauthorized("Invalid username or password.");

        var token = GenerateJwtToken(user);

        string displayName = user.Username;
        string? department = null;
        string? phoneNumber = null;

        if (user.Role == "Admin") displayName = "Administrator";
        else if (user.EmployeeId.HasValue) 
        {
            var emp = await _context.Employees.FindAsync(user.EmployeeId);
            if (emp != null)
            {
                displayName = emp.EmployeeName;
                department = emp.Department;
                phoneNumber = emp.PhoneNumber;
            }
        }
        else if (user.ClientId.HasValue)
        {
            var clt = await _context.Clients.FindAsync(user.ClientId);
            if (clt != null)
            {
                displayName = clt.ClientName;
                department = clt.Department;
                phoneNumber = clt.PhoneNumber;
            }
        }

        return Ok(new AuthResponseDto
        {
            Token = token,
            Username = user.Username,
            Role = user.Role,
            Name = displayName,
            Department = department,
            PhoneNumber = phoneNumber
        });
    }

    private string GenerateJwtToken(User user)
    {
        var jwtKey = _configuration["Jwt:Key"] ?? "SuperSecretSecurityFallbackSigningKeyTokenString123!";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role),
            new Claim("UserId", user.UserId.ToString())
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddDays(1),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}