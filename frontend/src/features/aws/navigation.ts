import {
    Cloud,
    Users,
    Database,
} from "lucide-react";

export const awsNavigation = {

    id: "aws",

    title: "AWS",

    icon: Cloud,

    items: [

        {
            id: "account",
            title: "Accounts",
            path: "/aws/accounts",
            icon: Users,
        },

        {
            id: "dynamodb",
            title: "DynamoDB",
            path: "/aws/dynamodb",
            icon: Database,
        },

    ],
};