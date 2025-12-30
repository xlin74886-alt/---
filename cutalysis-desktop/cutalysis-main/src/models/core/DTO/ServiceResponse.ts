export type ServiceResponse<T> = Promise<{
    code: number
    message: string       
    data: T
}>