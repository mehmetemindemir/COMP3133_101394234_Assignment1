const express = require("express");
const { ApolloServer } = require("apollo-server-express");
const jwt = require("jsonwebtoken");
const typeDefs = require("./schema/typeDefs");
const resolvers = require("./schema/resolvers");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

async function startServer() {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: ({ req }) => {
      const authHeader = req.headers.authorization || "";
      let user = null;
      let authError = null;

      if (authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7).trim();

        if (token) {
          try {
            user = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");
          } catch (err) {
            authError = "Invalid or expired token";
          }
        }
      }

      return { req, user, authError };
    },
  });

  await server.start();
  server.applyMiddleware({ app });
}

startServer();

module.exports = app;
