// orval.config.ts
module.exports = {
  api: {
    input: "http://localhost:3000/api/docs-json",
    output: {
      target: "./src/shared/api/generated/karateAPI.ts",
      client: "react-query",
      httpClient: "axios",
      schemas: "./src/shared/api/model",
      mock: false,
    },
    hooks: {
      after: {
        all: ["node scripts/fix-axios-import.js"],
      },
    },
  },
};
