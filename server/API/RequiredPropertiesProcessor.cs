using NJsonSchema;
using NJsonSchema.Generation;

namespace API;

// By default NSwag marks every property in the swagger document as optional,
// so the generated TypeScript client has "token?: string" everywhere.
// This marks every property that can't be null as required, e.g. "token: string".
// Nullable properties like "string? Comment" stay nullable ("comment: string | null").
public class RequiredPropertiesProcessor : ISchemaProcessor
{
    public void Process(SchemaProcessorContext context)
    {
        foreach (var property in context.Schema.ActualProperties.Values)
        {
            if (!property.IsNullable(SchemaType.OpenApi3))
            {
                property.IsRequired = true;
            }
        }
    }
}
