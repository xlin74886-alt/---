export interface LoginDTO {
    id: string
    token: string
}

export interface UserInfoDTO {
    active: number,
    avatar: string,
    id: number,
    password: number,
    role: string,
    storage_quota: number,
    used_storage: number,
    username: string,
    vip_level: number
}