using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Infra.Entities;
using Service.Security;

namespace Tests.Unit;

public class SecurityTests
{
    private readonly HashingPassword hashing = new();

    [Fact]
    public void Correct_password_is_verified()
    {
        var result = hashing.HashAndSaltPassword("secret123");

        Assert.True(hashing.VerifyPassword("secret123", result.Hash, result.Salt));
    }

    [Fact]
    public void Wrong_password_is_refused()
    {
        var result = hashing.HashAndSaltPassword("secret123");

        Assert.False(hashing.VerifyPassword("secret124", result.Hash, result.Salt));
    }

    [Fact]
    public void Same_password_gets_a_different_salt_and_hash()
    {
        var first = hashing.HashAndSaltPassword("secret123");
        var second = hashing.HashAndSaltPassword("secret123");

        Assert.NotEqual(first.Salt, second.Salt);
        Assert.NotEqual(first.Hash, second.Hash);
    }

    [Fact]
    public void Token_holds_the_user_id_email_and_role_but_no_password()
    {
        var options = new JwtOptions { Key = "unit-test-key-that-is-at-least-32-characters" };
        var user = new User { Email = "anna@test.dk", PasswordHash = [1, 2, 3], PasswordSalt = [4, 5, 6] };

        var text = new TokenGen(options).CreateToken(user, RoleNames.Accountant);
        var token = new JwtSecurityTokenHandler().ReadJwtToken(text);

        Assert.Equal(user.Id.ToString(), token.Claims.First(c => c.Type == ClaimTypes.NameIdentifier).Value);
        Assert.Equal("anna@test.dk", token.Claims.First(c => c.Type == ClaimTypes.Name).Value);
        Assert.Equal(RoleNames.Accountant, token.Claims.First(c => c.Type == ClaimTypes.Role).Value);
        Assert.DoesNotContain(token.Claims, c => c.Type.Contains("password", StringComparison.OrdinalIgnoreCase));
        Assert.Equal("Holiday-BE", token.Issuer);
    }
}
