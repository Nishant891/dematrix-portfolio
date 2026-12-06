---
date: 2026-12-04
---

# The Best Explanation of AWS

![Amazon Web Services](/images/writing/the-best-explanation-of-aws.webp)
*Amazon Web Services*

The cloud feels like magic, and it has opened up a plethora of opportunities.

In this article, we are going to understand one of the largest cloud providers: Amazon Web Services (AWS). You don’t need a lot of exposure to AWS. Some basic knowledge will do. I suggest you spin up a Docker instance of [Floci](https://github.com/floci-io/floci) so you can play around and replicate what you read and learn.

## Why AWS?

Assume that you vibe coded an application, and you are confident that it will blow up. How do you prepare for that kind of scale? Where does the application live? You have heard about databases, but how do you host one?

For a person with less technical knowledge, these look like very different problems to solve. And yes, they are. But there is a platform where you can solve all of these problems without hopping around different vendors, and where you can prepare your app for any amount of scale. That platform is AWS.

Amazon Web Services, as we call it, provides us with a variety of tools to create, deploy, monitor and scale an application.

## EC2

We have all heard about EC2, or Elastic Compute Cloud, and we know that it is a virtual machine. But what does that mean?

Imagine a huge computer with a 16-core CPU, 64 GB of RAM and 1 TiB of storage. Your application may not need all of this. So you decide to break this machine into 4 different machines, each with its own operating system. You create 4 machines, each with 4 cores, 16 GB of RAM and 250 GB of storage.

That is what is happening in an AWS data centre in some corner of the world.

- The technique used for this decomposition is called **virtualisation**.
- The technology used to achieve it is called a **hypervisor**.

A hypervisor is installed on a server. It provides us the ability to break that server into smaller machines, each with its own operating system. This helps us save space and use resources efficiently.

When you create an EC2 instance, you are claiming one of these machines. AWS uses tools to orchestrate this, so that no machine stays idle.

## Route 53

You now have an EC2 instance, and your application is running on it. The region you selected in AWS is Europe. How will a client send a request to this application?

AWS gives you a public IP address for this machine. For a user to access your application, they have to send a request to `http://<your_public_ip>/<your_route>`.

Of course, no one will be able to remember an IP address. They need something simple. Here comes DNS routing, or in AWS terms, **Route 53**.

It works like this:

1. You buy a domain name.
1. You create a hosted zone in Route 53 and add your domain to it.
1. Under the hosted zone, you create DNS records.

DNS records help you resolve the different subdomains of your application to an IP address. You can learn more about it here.

## CloudFront

Let’s say a person from Australia is trying to access your domain.

First, understand that a region in AWS (such as London or Sydney) contains multiple availability zones. An availability zone is where the data centres reside.

Your application is made up of a lot of different files. The user’s browser needs to download and process these files to show your site. A round trip from London to Sydney increases the latency.

Here comes **AWS CloudFront**, which is the AWS CDN (Content Delivery Network). As the name suggests, it delivers your application files (.html, .css, images and so on) from the location closest to the client. A person in Sydney will receive your application files from the location closest to them.

If you have not noticed, we have already covered three AWS services: EC2, Route 53 and CloudFront.

## IAM

Now that your basic architecture is ready, we should secure it as well. We can secure our application in two ways: internal access management and external threat protection.

Let’s start with internal access. You can configure who can access what in AWS using **IAM** (Identity and Access Management). You need to understand three key terms: user, policy and role.

- **User:** A user in IAM is an entity that represents a person or an application. Yes, an application can be a user too.
- **Policy:** A policy is a set of permissions that allows or disallows a user to perform certain actions. For example, a user with a Route 53 based policy might not be able to create another EC2 instance. You can define a policy in the AWS console using simple JSON.
- **Role:** A role is an identity with permissions that can be assumed temporarily. What makes it different from an IAM user is that it does not have passwords or access keys. A good example is an EC2 instance accessing an S3 bucket.

## VPC

Moving on to protection from external threats. We set up a **VPC** (Virtual Private Cloud) in AWS to tackle this problem.

The idea is to design a system where the important services that host sensitive data are kept isolated from the internet. In an application, this data is stored in databases and file storage. These components are the most sensitive ones. Other components, such as an EC2 server, need access to the internet in order to communicate with a client.

### Public and private subnets

We can solve these problems by using public and private subnets.

A subnet is a subset of a bigger network. Two subnets are isolated from one another, and they communicate using a gateway (you can think of it as a router).

This is deep networking, so we won’t go into the details. Just know this:

- **Public subnets** are accessible from the internet.
- **Private subnets** are restricted, and are accessible only to clients from the allowed network.

### Building the architecture

Let’s create this architecture.

1. Start by creating a literal VPC in AWS. You will get an option to choose your region and assign subnets.
1. Create the public and private subnets, and assign a CIDR to each of them.
1. Create an internet gateway and connect it to this VPC.
1. Finally, place your services in these subnets. Assign a public subnet IP address to two EC2 instances, and a private subnet IP address to your AWS RDS (database).

Note the public IP address when you get one in the console. Your EC2 instance is now reachable through the internet gateway, and you can connect to it from your phone as well.

### Adding a defence system

Wait, we cannot just keep it like that. The server has direct access to the internet, and malicious port scanners can storm it with thousands of requests that can put it offline. So we create a defence system in front of it.

We can build this defence system using a load balancer to distribute the traffic, and pair it with a firewall to block malicious or repeated requests made over a short period of time.

## Databases

Now let’s spin up a database in the private subnet.

### Amazon RDS

We will use **Amazon RDS** for this purpose, which is Amazon’s implementation of an RDBMS (relational database). You would use this type of database when you have relational data in your application, like users, departments and different classes that need relationships between one another.

### DynamoDB and DocumentDB

Since this is the first time you are creating an application, the entire schema might not be laid out yet. You may have to update it constantly to fit your growing application’s needs.

So you would probably want to start with **AWS DynamoDB**, which stores data as key-value pairs and doesn’t require a fixed relational schema.

**DynamoDB** is Amazon’s implementation of MongoDB, which stores data as JSON-like documents.

### Other databases

AWS offers many other types of databases to fit your needs:

- **Neptune:** a graph database that stores data as nodes and edges.
- **Redshift:** a data warehouse for enormous amounts of data, used for large-scale data analysis and data modelling.
- **ElastiCache and MemoryDB:** these serve as a cache, like Redis. They store data in memory, which helps in faster retrieval. They are also intelligent enough to cache selectively, based on what was accessed most recently.

## S3

If you haven’t thought about it until now, storing files and images in a database is not a good practice. Databases are very good at storing structured data, not an image or a video file. Files like these eat up your space and increase your storage bill.

For these types of data, it is best to use Amazon’s object storage, **S3**. S3 stores data as objects, which saves space and provides faster lookup and access.

### Private and public buckets

You can create an S3 bucket in two ways:

- **Private:** requires authorisation to access the data.
- **Public:** allows anyone to retrieve data from your bucket.

In both cases, the bucket is reachable from the internet.

It is a good practice to create a private bucket and use a secure access method to get the data. For instance, you can pair your private S3 bucket with CloudFront using OAC (Origin Access Control). CloudFront can then retrieve your website files (HTML, CSS, images, videos and so on) and distribute them from the servers closest to your clients.

## VPC endpoints

S3 is an Amazon-hosted service. It is not a server that you can spin up and get an IP address for. Your data resides on Amazon’s network.

Since your private subnet is isolated, how will it access this data? For the private subnet, the S3 bucket is just another part of the internet.

This can be done using a **VPC endpoint**. A VPC endpoint allows resources inside your VPC to access AWS services privately, without going through the internet. With the help of Amazon’s internal networking, your EC2 instance can access the S3 bucket without leaving the network.

You can create VPC endpoints from AWS Console -> VPC -> Endpoints.

## Lambda

Some tasks in your application do not need to run all the time. Here are two examples:

- A user uploads a very big file to S3, and you want to compress that file to save storage.
- Someone registers in your application, and you want to send them a welcome email.

If you keep an EC2 instance running only for these tasks, it will sit idle most of the time and just increase your cost.

Instead, you can create small blocks of code, called functions, that run only when a certain condition is met. This service is known as **AWS Lambda**. A Lambda function starts when something triggers it, runs until it completes its work, and then stops. You pay only for the time the function is running. A single run can last up to 15 minutes, so Lambda is meant for short tasks.

For the first example, S3 can trigger your Lambda function every time a new file is uploaded. The function compresses the file and saves the smaller version back to the bucket.

### EventBridge

For the second example, we use a service known as **Amazon EventBridge**. EventBridge connects your application to other AWS services. It receives an event (a message that says something happened), checks it against the rules you have set, and passes it to the right service to act on it.

EventBridge does not do the work itself. It only makes sure the event reaches the service that will do the work.

### EC2 + Eventbridge + AWS Lambda + SES

To send the email, we use **Amazon SES** (Simple Email Service), which is the AWS service for sending emails.

Here is how the three services work together:

1. A user registers in your application, which is running on EC2.
1. Your application sends a “user registered” event to EventBridge.
1. EventBridge matches the event with a rule and triggers your Lambda function.
1. The Lambda function uses SES to send the welcome email.

Your EC2 instance only has to report that a user registered. Everything else happens outside it, and you pay for it only when it runs.

## CloudWatch

Your application is now deployed, secured and storing data. But how do you know if it is healthy? Remember, you are expecting it to blow up. You need to know when your servers are struggling before your users tell you.

Here comes **Amazon CloudWatch**, the monitoring service of AWS. Think of it as the dashboard of a car. It does not drive the car for you, but it tells you the speed, the fuel level and when something is wrong.

CloudWatch gives you four main things:

- **Metrics:** numbers that describe how your resources are doing, such as the CPU usage of your EC2 instance or the number of connections to your RDS database.
- **Logs:** the messages and errors written by your application and your AWS services, collected in one place so you can search through them.
- **Alarms:** rules that watch a metric and alert you when it crosses a limit. For example, you can get a notification when the CPU usage of your EC2 instance stays above 80% for five minutes.
- **Dashboards:** a single screen where you can see graphs of the metrics you care about.

Most AWS services send their basic metrics to CloudWatch automatically, so you can start monitoring without much setup.

## Wrap up

We started with an application and a simple question: where does it live, and how do we prepare it for scale? Along the way, we built a complete architecture on AWS.

AWS has many more services than the ones we covered here, but these are the building blocks that most applications start with. Once you understand how they fit together, the rest of AWS becomes much easier to learn.

The best way to make this stick is to build it yourself. Spin up your environment, create each piece one by one, and see how they connect.
