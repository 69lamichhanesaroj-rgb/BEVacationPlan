using LinqToDB.Mapping;
namespace Infra.Entities;

[Table(Name="Users")]
public class User
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "Email"), NotNull]
    public string Email { get; set; }= string.Empty;

    [Column(Name = "PasswordHash"), NotNull]
    public byte[] PasswordHash { get; set; } = Array.Empty<byte>();

    [Column(Name = "RoleId"), NotNull]
    public Guid RoleId { get; set; }
    
    [Column(Name = "PasswordSalt"), NotNull]
    public byte[] PasswordSalt { get; set; } = Array.Empty<byte>();
    

    [Association(ThisKey = nameof(RoleId), OtherKey = nameof(Role.Id), CanBeNull = false)]
    public Role Role { get; set; } = null!;
}

