using System.Data;
using MySqlConnector;

namespace NoiThatStore.Api.Data;

public sealed class MySqlConnectionFactory(IConfiguration configuration) : IDbConnectionFactory
{
    public IDbConnection CreateConnection()
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException("Thiếu cấu hình ConnectionStrings:DefaultConnection trong appsettings.");

        return new MySqlConnection(connectionString);
    }
}
