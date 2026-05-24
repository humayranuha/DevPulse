export const sendSuccess = (res: any, statusCode: number, message: string, data: any = null) => {
    const response: any = {
        success: true,
        message
    };
    if (data !== null) response.data = data;
    res.status(statusCode).json(response);
};

export const sendError = (res: any, statusCode: number, message: string, errors: any = null) => {
    const response: any = {
        success: false,
        message
    };
    if (errors !== null) response.errors = errors;
    res.status(statusCode).json(response);
};