using LinqToDB.Mapping;
namespace Infra.Entities;

// One row = one thing that happened to a request. Rows are only INSERTED, never updated or deleted.
[Table(Name = "HolidayRequestEvents")]
public class HolidayRequestEvent
{
    [PrimaryKey]
    public Guid Id { get; set; } = Guid.NewGuid();

    [Column(Name = "RequestId"), NotNull]
    public Guid RequestId { get; set; }

    [Column(Name = "EventType"), NotNull]
    public string EventType { get; set; } = string.Empty; // Submitted, Approved, CancellationRequested...

    [Column(Name = "ByUserId"), NotNull]
    public Guid ByUserId { get; set; } // who did it

    [Column(Name = "AtUtc"), NotNull]
    public DateTime AtUtc { get; set; }

    [Column(Name = "Note")]
    public string? Note { get; set; }
}