using LinqToDB.Mapping;
namespace Infra.Entities;

[Table("Roles")]
public class Role
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "RoleName"), NotNull]
    public string RoleName { get; set; }= string.Empty;

}