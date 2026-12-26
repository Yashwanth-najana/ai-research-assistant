
const knowledgeBase = [
  {
    topic: "AWS",
    keywords: ["aws", "amazon web services", "cloud"],
    information:
      "AWS is a cloud computing platform that provides services such as EC2, S3, RDS, Lambda, and VPC.",
  },
  {
    topic: "AWS EC2",
    keywords: [
      "ec2",
      "elastic compute cloud",
      "virtual server",
      "aws ec2",
    ],
    information:
      "Amazon EC2 is an AWS service that provides scalable virtual servers in the cloud. Users can launch, manage, and scale virtual machines using different instance types.",
  },
  {
    topic: "AWS S3",
    keywords: [
      "s3",
      "amazon s3",
      "simple storage service",
      "object storage",
    ],
    information:
      "Amazon S3 is an AWS object storage service used to store and retrieve files, images, backups, and other data. It provides buckets, objects, versioning, lifecycle policies, and multiple storage classes.",
  },
  {
    topic: "AWS RDS",
    keywords: [
      "rds",
      "amazon rds",
      "relational database service",
      "managed database",
    ],
    information:
      "Amazon RDS is a managed relational database service that simplifies database setup, operation, backups, and maintenance. It supports database engines such as MySQL, PostgreSQL, and MariaDB.",
  },
  {
    topic: "AWS Lambda",
    keywords: [
      "lambda",
      "aws lambda",
      "serverless",
      "serverless computing",
    ],
    information:
      "AWS Lambda is a serverless compute service that runs code in response to events without requiring users to manage servers.",
  },
  {
    topic: "Docker",
    keywords: [
      "docker",
      "container",
      "containers",
      "containerization",
    ],
    information:
      "Docker is a platform used to build, package, and run applications inside lightweight containers. Docker images package application code and dependencies so applications can run consistently across environments.",
  },
  {
    topic: "Kubernetes",
    keywords: [
      "kubernetes",
      "k8s",
      "container orchestration",
    ],
    information:
      "Kubernetes is an open-source container orchestration platform used to deploy, scale, and manage containerized applications across clusters of machines.",
  },
];

export function searchKnowledge(query: string) {
  const searchTerms = query
    .toLowerCase()
    .split(/[\s,.-]+/)
    .filter((term) => term.length > 1);

  const results = knowledgeBase
    .map((item) => {
      const searchableText = [
        item.topic,
        ...item.keywords,
        item.information,
      ]
        .join(" ")
        .toLowerCase();

      const matchedTerms = searchTerms.filter((term) =>
        searchableText.includes(term)
      );

      return {
        item,
        score: matchedTerms.length,
      };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((result) => result.item);

  return results.length > 0
    ? results
    : "No matching information found in the knowledge base.";
}