import { reactive, type Ref } from 'vue'
import type { Group } from '../types'

export default function useGroupMembers(selectedGroup: Ref<Group | null>) {
    // 成员相关的状态
    const membersState = reactive({
        searchText: '',
        selectedMembers: new Set<string>(),
        isInviteDialogVisible: false,
        filterRole: 'all', // 'all' | 'admin' | 'member'
    })

    // 成员相关方法
    function inviteMember() {
        console.log('邀请成员')
        // 这里可以打开邀请成员对话框
    }

    function removeMember() {
        console.log('移除成员')
        // 这里可以移除选中的成员
    }

    function changeRole() {
        console.log('更改角色')
        // 这里可以更改成员角色
    }

    function searchMembers() {
        console.log('搜索成员')
        // 这里可以搜索成员
    }

    return {
        // 状态
        membersState,
        
        // 方法
        inviteMember,
        removeMember,
        changeRole,
        searchMembers,
    }
} 