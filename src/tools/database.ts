const database = [
  { id: 1, name: "EC2", category: "Compute", description: "Virtual servers in AWS." },
  { id: 2, name: "S3", category: "Storage", description: "Object storage in AWS." },
  { id: 3, name: "RDS", category: "Database", description: "Managed relational database service." },
  { id: 4, name: "Lambda", category: "Compute", description: "Serverless compute service." },
];

export function queryDatabase(category: string) {
  const results = database.filter(
    (item) => item.category.toLowerCase() === category.toLowerCase()
  );

  return results.length > 0
    ? results
    : "No matching records found.";
}