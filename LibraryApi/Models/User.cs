namespace LibraryApi.Models;

public class User
{
    public int UserId { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "User"; // Admin, Client, Employee
    public int? EmployeeId { get; set; }
    public int? ClientId { get; set; }
}