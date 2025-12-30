import { ref, reactive, onMounted, onUnmounted } from 'vue'
import useGroupCourse from './useGroupCourse'
import useGroupKnowledge from './useGroupKnowledge'
import useGroupSpace from './useGroupSpace'
import useGroupMembers from './useGroupMembers'
import useGroupManagement from './useGroupManagement'
import { 
    getMyGroups, 
    getGroupDetail, 
    postCreateGroup, 
    postJoinGroup 
} from '@/service/groupService'
import type { CreateGroupDTO, GroupDTO } from '@/models/core/DTO/GroupServiceDTO'

export default function useGroup() {
    // 小组相关状态
    const isDropdownOpen = ref(false)
    const showJoinGroupDialog = ref(false)
    const showCreateGroupDialog = ref(false)
    const inviteCode = ref('')
    const newGroupName = ref('')
    const newGroupDesc = ref('')
    const selectedGroup = ref<GroupDTO | null>(null)
    const activeTabIndex = ref(0)
    
    // 加载状态
    const isLoading = ref(false)
    const isCreating = ref(false)
    const isJoining = ref(false)
    const error = ref<string | null>(null)

    // 小组列表
    const joinedGroups = reactive<GroupDTO[]>([])

    // Tab配置
    const tabList = [
        { name: '小组课程', icon: undefined },
        { name: '小组知识库', icon: undefined },
        { name: '小组空间', icon: undefined },
        { name: '小组成员', icon: undefined },
        { name: '小组管理', icon: undefined }
    ]

    // 使用各个tab的composable
    const courseTab = useGroupCourse(selectedGroup)
    const knowledgeTab = useGroupKnowledge(selectedGroup)
    const spaceTab = useGroupSpace(selectedGroup)
    const membersTab = useGroupMembers(selectedGroup)
    const managementTab = useGroupManagement(selectedGroup)

    // 获取我的小组列表
    async function loadMyGroups() {
        try {
            isLoading.value = true
            error.value = null
            
            const response = await getMyGroups()
            if (response.code === 200) {
                // 转换数据格式并添加计算属性
                const groups = response.data || []
                
                joinedGroups.splice(0, joinedGroups.length, ...groups)
                
                // 如果没有选中的小组且有小组列表，选中第一个
                if (!selectedGroup.value && groups.length > 0) {
                    await selectGroup(groups[0])
                }
            } else {
                error.value = response.message || '获取小组列表失败'
            }
        } catch (err) {
            error.value = err instanceof Error ? err.message : '网络错误'
            console.error('加载小组列表失败:', err)
        } finally {
            isLoading.value = false
        }
    }

    // 获取小组详情
    async function loadGroupDetail(groupId: number) {
        try {
            const response = await getGroupDetail(groupId)
            if (response.code === 200) {
                return response.data
            } else {
                throw new Error(response.message || '获取小组详情失败')
            }
        } catch (err) {
            console.error('加载小组详情失败:', err)
            throw err
        }
    }

    // 小组相关方法
    function toggleDropdown() {
        isDropdownOpen.value = !isDropdownOpen.value
    }

    async function selectGroup(group: GroupDTO) {
        try {
            // 如果需要更详细的信息，加载小组详情
            const detailGroup = await loadGroupDetail(group.id)
            selectedGroup.value = detailGroup
            isDropdownOpen.value = false
        } catch (err) {
            selectedGroup.value = group
            isDropdownOpen.value = false
        }
    }

    async function joinGroup() {
        if (!inviteCode.value.trim()) {
            error.value = '请输入邀请码'
            return
        }

        try {
            isJoining.value = true
            error.value = null
            
            // 这里假设邀请码就是小组ID，实际项目中可能需要不同的处理
            const groupId = parseInt(inviteCode.value)
            if (isNaN(groupId)) {
                error.value = '邀请码格式错误'
                return
            }
            
            const response = await postJoinGroup(groupId)
            if (response.code === 200) {
                // 加入成功后重新加载小组列表
                await loadMyGroups()
                showJoinGroupDialog.value = false
                inviteCode.value = ''
            } else {
                error.value = response.message || '加入小组失败'
            }
        } catch (err) {
            error.value = err instanceof Error ? err.message : '网络错误'
            console.error('加入小组失败:', err)
        } finally {
            isJoining.value = false
        }
    }

    async function createGroup() {
        if (!newGroupName.value.trim()) {
            error.value = '请输入小组名称'
            return
        }

        try {
            isCreating.value = true
            error.value = null
            
            const response = await postCreateGroup(newGroupName.value)
            if (response.code === 200) {
                // 创建成功后重新加载小组列表
                await loadMyGroups()
                
                // 选择新创建的小组
                const newGroup = joinedGroups.find(g => g.id === response.data.group_id)
                if (newGroup) {
                    await selectGroup(newGroup)
                }
                
                showCreateGroupDialog.value = false
                newGroupName.value = ''
                newGroupDesc.value = ''
            } else {
                error.value = response.message || '创建小组失败'
            }
        } catch (err) {
            error.value = err instanceof Error ? err.message : '网络错误'
            console.error('创建小组失败:', err)
        } finally {
            isCreating.value = false
        }
    }

    // 点击外部关闭下拉框
    function handleClickOutside(event: Event) {
        const target = event.target as HTMLElement
        if (!target.closest('.relative')) {
            isDropdownOpen.value = false
        }
    }

    // 生命周期
    onMounted(() => {
        document.addEventListener('click', handleClickOutside)
        // 初始化加载小组列表
        loadMyGroups()
    })

    onUnmounted(() => {
        document.removeEventListener('click', handleClickOutside)
    })

    return {
        // 小组基础状态
        isDropdownOpen,
        showJoinGroupDialog,
        showCreateGroupDialog,
        inviteCode,
        newGroupName,
        newGroupDesc,
        selectedGroup,
        activeTabIndex,
        
        // 加载状态
        isLoading,
        isCreating,
        isJoining,
        error,
        
        // 计算属性
        tabList,
        joinedGroups,
        
        // 小组基础方法
        toggleDropdown,
        selectGroup,
        joinGroup,
        createGroup,
        loadMyGroups,
        loadGroupDetail,
        
        // 课程Tab相关
        courseState: courseTab.courseState,
        selectedCount: courseTab.selectedCount,
        groupCourses: courseTab.groupCourses,
        formatTime: courseTab.formatTime,
        onCourseClick: courseTab.onCourseClick,
        onRenameBtnClick: courseTab.onRenameBtnClick,
        confirmRename: courseTab.confirmRename,
        cancelRename: courseTab.cancelRename,
        onBackupBtnClick: courseTab.onBackupBtnClick,
        toggleMultiSelect: courseTab.toggleMultiSelect,
        toggleCourseSelect: courseTab.toggleCourseSelect,
        showDeleteDialog: courseTab.showDeleteDialog,
        cancelDelete: courseTab.cancelDelete,
        confirmDelete: courseTab.confirmDelete,
        importCourse: courseTab.importCourse,
        createCourse: courseTab.createCourse,
        
        // 知识库Tab相关
        knowledgeState: knowledgeTab.knowledgeState,
        addKnowledge: knowledgeTab.addKnowledge,
        uploadFile: knowledgeTab.uploadFile,
        deleteKnowledge: knowledgeTab.deleteKnowledge,
        searchKnowledge: knowledgeTab.searchKnowledge,
        
        // 空间Tab相关
        spaceState: spaceTab.spaceState,
        createSpace: spaceTab.createSpace,
        deleteSpace: spaceTab.deleteSpace,
        shareSpace: spaceTab.shareSpace,
        toggleViewMode: spaceTab.toggleViewMode,
        
        // 成员Tab相关
        membersState: membersTab.membersState,
        inviteMember: membersTab.inviteMember,
        removeMember: membersTab.removeMember,
        changeRole: membersTab.changeRole,
        searchMembers: membersTab.searchMembers,
        
        // 管理Tab相关
        managementState: managementTab.managementState,
        editGroup: managementTab.editGroup,
        saveGroup: managementTab.saveGroup,
        cancelEdit: managementTab.cancelEdit,
        deleteGroup: managementTab.deleteGroup,
        transferOwnership: managementTab.transferOwnership,
    }
} 