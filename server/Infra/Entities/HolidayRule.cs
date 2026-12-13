using LinqToDB.Mapping;

namespace Infra.Entities;

// One row = "from this date, this rule has this value". Rows are only INSERTED, never updated or deleted.
[Table(Name = "HolidayRules")]
public class HolidayRule
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "RuleKey"), NotNull]
    public string RuleKey { get; set; } = string.Empty;       // e.g. "Week15.DaysPerMonth"

    [Column(Name = "RuleValue"), NotNull]
    public string RuleValue { get; set; } = string.Empty;     // always text: "2.08", "true"

    [Column(Name = "EffectiveFrom"), NotNull]
    public DateOnly EffectiveFrom { get; set; }

    [Column(Name = "CreatedByUserId")]
    public Guid? CreatedByUserId { get; set; }                 // null = created by the system (seeding)

    [Column(Name = "CreatedAtUtc"), NotNull]
    public DateTime CreatedAtUtc { get; set; }
}