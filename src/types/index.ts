export const USER_ROLE = {
    CONTRIBUTOR: "contributor",
    MAINTAINER: "maintainer"
} as const;

export type UserRole = "contributor" | "maintainer";

export const ISSUE_TYPE = {
    BUG: "bug",
    FEATURE_REQUEST: "feature_request"
} as const;

export type IssueType = "bug" | "feature_request";

export const ISSUE_STATUS = {
    OPEN: "open",
    IN_PROGRESS: "in_progress",
    RESOLVED: "resolved"
} as const;

export type IssueStatus = "open" | "in_progress" | "resolved";