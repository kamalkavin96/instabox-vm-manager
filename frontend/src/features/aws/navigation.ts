import {
    Cloud,
    Users,
    Database,
} from "lucide-react";

export const awsNavigation = {

    id: "aws",

    title: "Amazon Web Services",

    icon: Cloud,

    items: [

        {
            title: "Accounts",
            path: "/aws/accounts",
            icon: Users,
        },

        {
            title: "DynamoDB",
            path: "/aws/dynamodb",
            icon: Database,
        },

    ],
};