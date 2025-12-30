import type { ServiceResponse } from "@/models/core/DTO/ServiceResponse";
import type { 
    GroupListDTO, 
    GroupDetailDTO, 
    UpdateGroupRequestDTO,
    SendMessageRequestDTO,
    CreateGroupDTO,
    SetMemberRoleRequestDTO
} from "@/models/core/DTO/GroupServiceDTO";
import { http } from "./http";

// 小组基本管理
export function postCreateGroup(name: string, knowledge_graph_id?: number): ServiceResponse<CreateGroupDTO> {
    return http.post('/group/create', { name, knowledge_graph_id });
}

// 获取我的小组列表
export function getMyGroups(): ServiceResponse<GroupListDTO> {
    return http.get('/group/my');
}

// 获取小组详情
export function getGroupDetail(groupId: number): ServiceResponse<GroupDetailDTO> {
    return http.get('/group/detail', { params: { group_id: groupId } });
}

// 更新小组信息
export function putUpdateGroup(groupId: number, data: UpdateGroupRequestDTO): ServiceResponse<void> {
    return http.put('/group/update', data, { params: { group_id: groupId } });
}

// 删除小组
export function deleteGroup(groupId: number): ServiceResponse<void> {
    return http.delete('/group/delete', { params: { group_id: groupId } });
}

// 成员管理
export function postJoinGroup(groupId: number): ServiceResponse<void> {
    return http.post('/group/join', {}, { params: { group_id: groupId } });
}

// 退出小组
export function deleteLeaveGroup(groupId: number): ServiceResponse<void> {
    return http.delete('/group/leave', { params: { group_id: groupId } });
}

// 移除小组成员
export function deleteRemoveMember(groupId: number, memberId: number): ServiceResponse<void> {
    return http.delete('/group/remove_member', { 
        params: { 
            group_id: groupId, 
            member_id: memberId 
        } 
    });
}

export function putSetMemberRole(groupId: number, memberId: number, data: SetMemberRoleRequestDTO): ServiceResponse<void> {
    return http.put('/group/set_role', data, { 
        params: { 
            group_id: groupId, 
            member_id: memberId 
        } 
    });
}

// 聊天功能
export function postSendMessage(groupId: number, data: SendMessageRequestDTO): ServiceResponse<void> {
    return http.post('/group/chat', data, { params: { group_id: groupId } });
} 