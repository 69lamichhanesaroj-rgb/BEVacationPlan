using LinqToDB.Mapping;

namespace Infra.Entities;

// One row = one calendar date that never counts as a holiday day (besides weekends).
[Table(Name = "NonWorkingDays")]
public class NonWorkingDay
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "Date"), NotNull]
    public DateOnly Date { get; set; }

    [Column(Name = "Name"), NotNull]
    public string Name { get; set; } = string.Empty;        // Nytårsdag, Juleaften (New Year's Day, Christmas Eve)

    [Column(Name = "Kind"), NotNull]
    public string Kind { get; set; } = string.Empty;        // PublicHoliday or CompanyDay

    [Column(Name = "CreatedByUserId")]
    public Guid? CreatedByUserId { get; set; } // null = created by the system (seeding)

    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; } // when the row was created in the database
}