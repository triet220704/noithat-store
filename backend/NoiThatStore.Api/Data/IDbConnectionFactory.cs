using System.Data;

namespace NoiThatStore.Api.Data;

public interface IDbConnectionFactory
{
    IDbConnection CreateConnection();
}
