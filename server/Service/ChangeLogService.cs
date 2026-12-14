using Infra;
using Infra.Entities;
using LinqToDB;

namespace Service;

// Every change in the system writes a line here. The other services call Add inside their own
// transaction, so the change and its log line are saved together (or not at all).
public class ChangeLogService(AppDataConnection db)
{
    public void Add(Guid? byUserId, string text)
    {
        db.Insert(new ChangeLogEntry
        {
            AtUtc = DateTime.UtcNow,
            ByUserId = byUserId,
            Text = text
        });
    }

    // The whole log, newest first
    public List<ChangeLogEntryDto> GetAll()
    {
        var emails = db.Users.ToList().ToDictionary(u => u.Id, u => u.Email);

        return db.ChangeLog.ToList()
            .OrderByDescending(e => e.AtUtc)
            .Select(e => new ChangeLogEntryDto(e.Id, e.AtUtc,
                e.ByUserId is null ? "System" : emails.GetValueOrDefault(e.ByUserId.Value, "deleted user"), e.Text))
            .ToList();
    }
}
