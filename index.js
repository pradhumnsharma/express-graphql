import express from "express";
import { graphqlHTTP } from "express-graphql";
import schema from "./data/schema";
import resolvers from "./data/resolvers";

require('dotenv').config();

const app = express();

app.get("/", (req, res) => {
  res.send("Hello, GraphQL!");
});

app.use(
  "/graphql",
  graphqlHTTP({
    schema: schema,
    rootValue: resolvers,
    graphiql: true,
  })
);

app.listen(8080, () => {
  console.log("Server is running on http://localhost:8080");
});
