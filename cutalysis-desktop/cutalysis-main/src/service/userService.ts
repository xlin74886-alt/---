import type { ServiceResponse } from "@/models/core/DTO/ServiceResponse";
import type { LoginDTO, UserInfoDTO } from "@/models/core/DTO/UserServiceDTO";
import { http } from "./http";

export function postUserLogin(username: string, password: string): ServiceResponse<LoginDTO>{
    return http.post('/user/login', { username, password })
}

export function getUserInfo(): ServiceResponse<UserInfoDTO>{
    return http.get('/user/info')
}
