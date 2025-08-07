import { buildSchema } from "graphql";

// The schema defines the query type with various object types and then resolver actually resolve the results.
const schema = buildSchema(`
    type Store {
        id: ID!
        name: String!
        location: String!
    }

    type Product {
        id: ID!
        name: String!
        price: Float!
        stores: [Store]!
        category: ProductCategory
    }

    enum ProductCategory {
        ELECTRONICS
        CLOTHING
        FOOD
    }

    type Student {
        id: ID!
        name: String!
        age: Int!
        email: String!
    }

    # This is the root query type that defines the entry points for queries.
    type Query {
        getProduct(id: ID!): Product
        getAllProducts: [Product!]!
        student: Student
    }

    input StoreInput {
        id: ID!
        name: String!
        location: String!
    }

    input ProductInput {
        name: String!
        price: Float!
        stores: [StoreInput!]!
        category: ProductCategory
    }

    # This defines the mutation type for creating and removing products.
    # Mutations are used to modify data on the server.
    # They can also return the modified data.
    type Mutation {
        createProduct(input: ProductInput!): Product!
        removeProduct(id: ID!): Product!
    }
`);

export default schema;
