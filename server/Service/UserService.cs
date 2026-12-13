using Infra;
using Infra.Entities;
using LinqToDB;
using Service.Security;

namespace Service;

public class UserService(AppDataConnection db, HashingPassword hp, ChangeLogService changeLog)
{
    public List<UserDto> GetUsers()
    {
        return (from u in db.Users
                join r in db.Roles on u.RoleId equals r.Id
                select new UserDto(u.Id, u.Email, r.RoleName)).ToList();
    }

    public UserDto? GetUser(Guid id)
    {
        return (from u in db.Users
                join r in db.Roles on u.RoleId equals r.Id
                where u.Id == id
                select new UserDto(u.Id, u.Email, r.RoleName)).SingleOrDefault();
    }

    // NEW (was missing from Step 7): only ONE accountant and ONE system owner may exist.
    // exceptUserId = the user we are saving, so the current holder can keep their own role.
    private void EnsureRoleIsFree(Guid roleId, Guid exceptUserId)
    {
        var role = db.Roles.Single(r => r.Id == roleId);
        if (role.RoleName == RoleNames.Employee)
            return;

        if (db.Users.Any(u => u.RoleId == roleId && u.Id != exceptUserId))
            throw new InvalidOperationException($"There can only be one {role.RoleName}.");
    }

    // Returns the new user's id. EmployeeService needs it.
    public Guid CreateUser(string email, Guid roleId, string password, Guid actorUserId)
    {
        email = email.Trim().ToLowerInvariant();
        if (db.Users.Any(u => u.Email == email))
            throw new InvalidOperationException("Email already exists.");

        EnsureRoleIsFree(roleId, Guid.Empty);   // Guid.Empty = nobody to ignore

        var result = hp.HashAndSaltPassword(password);
        var row = new User
        {
            Email = email,
            RoleId = roleId,
            PasswordHash = result.Hash,
            PasswordSalt = result.Salt
        };
        db.Insert(row);

        var roleName = db.Roles.Single(r => r.Id == roleId).RoleName;
        changeLog.Add(actorUserId, $"User {email} created ({roleName})");
        return row.Id;
    }

    public void UpdateUser(Guid id, string email, Guid roleId, string? password, Guid actorUserId)
    {
        var user = db.Users.SingleOrDefault(u => u.Id == id)
                   ?? throw new InvalidOperationException("User not found.");

        email = email.Trim().ToLowerInvariant();
        if (db.Users.Any(u => u.Email == email && u.Id != id))
            throw new InvalidOperationException("Email already exists.");

        EnsureRoleIsFree(roleId, id);

        var oldEmail = user.Email;
        user.Email = email;
        user.RoleId = roleId;

        if (!string.IsNullOrEmpty(password))
        {// hashing on create and change of password.
            var hash = hp.HashAndSaltPassword(password);
            user.PasswordHash = hash.Hash;
            user.PasswordSalt = hash.Salt;
        }

        using var transaction = db.BeginTransaction();
        db.Update(user);

        var roleName = db.Roles.Single(r => r.Id == roleId).RoleName;
        var passwordText = string.IsNullOrEmpty(password) ? "" : ", new password";
        changeLog.Add(actorUserId, $"User {oldEmail} updated: email {email}, role {roleName}{passwordText}");
        transaction.Commit();
    }

    public void DeleteUser(Guid id, Guid actorUserId)
    {
        var user = db.Users.SingleOrDefault(u => u.Id == id)
                   ?? throw new InvalidOperationException("User not found.");

        if (db.Employees.Any(e => e.UserId == id))
        {
            throw new InvalidOperationException("Deactivate the employee instead of deleting the user, history must be kept.");
        }

        // NEW: the one accountant / system owner must never disappear.
        var role = db.Roles.Single(r => r.Id == user.RoleId);
        if (role.RoleName != RoleNames.Employee)
            throw new InvalidOperationException($"The {role.RoleName} account cannot be deleted. Change its email instead.");

        using var transaction = db.BeginTransaction();
        db.Delete(user);
        changeLog.Add(actorUserId, $"User {user.Email} deleted");
        transaction.Commit();
    }
}