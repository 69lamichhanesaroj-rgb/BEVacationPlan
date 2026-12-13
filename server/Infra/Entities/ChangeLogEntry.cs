using LinqToDB.Mapping;

namespace Infra.Entities;

// One line in the change log: who changed what, and when.
[Table(Name = "ChangeLog")]
public class ChangeLogEntry
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "AtUtc"), NotNull]
    public DateTime AtUtc { get; set; }

    [Column(Name = "ByUserId")]
    public Guid? ByUserId { get; set; } // null = done by the system

    [Column(Name = "Text"), NotNull]
    public string Text { get; set; } = string.Empty; // e.g. "Rule DebtMaxWeeks set to 1 from 2027-01-01"
}
