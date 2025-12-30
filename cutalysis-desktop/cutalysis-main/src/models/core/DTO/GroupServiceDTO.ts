// 小组基本信息
export interface GroupDTO {
    id: number
    name: string
    creator_id: number
    knowledge_graph_id?: number
    creator_name?: string
    chat_history?: ChatMessageDTO[]
    members?: GroupMemberDTO[]
}

// 小组成员信息
export interface GroupMemberDTO {
    user_id: number
    username: string
    avatar: string
    role: string
}

// 聊天消息
export interface ChatMessageDTO {
    user_id: number
    message: string
    timestamp: number
}

// 创建小组响应
export interface CreateGroupDTO {
    group_id: number
}

// 更新小组请求
export interface UpdateGroupRequestDTO {
    name: string
    knowledge_graph_id?: number
}

// 发送消息请求
export interface SendMessageRequestDTO {
    message: string
}

// 设置成员角色请求
export interface SetMemberRoleRequestDTO {
    role: string
}

// 小组列表响应
export type GroupListDTO = GroupDTO[]

// 小组详情响应
export type GroupDetailDTO = GroupDTO 