<template>
    <div class="h-full overflow-y-auto p-4 gap-4 flex flex-col justify-start flex-grow">
            <!-- 顶部标题区域 -->
            <div class="flex items-start">
                <h1 class="text-xl font-bold text-white">
                    我加入的小组（{{ joinedGroups.length }}）
                </h1>
            </div>

            <!-- 小组选择和操作区域 -->
            <div class="flex gap-4">
                <!-- 小组选择下拉框 -->
                <div class="relative flex-1">
                    <div class="flex items-center justify-between p-4 bg-gray-800 border border-gray-600 rounded-lg cursor-pointer hover:border-gray-500 transition-colors"
                        @click="toggleDropdown">
                        <div class="flex items-center gap-3">
                            <img :src="groupIcon" class="w-5 h-5" />
                            <span class="text-white font-medium">
                                {{ selectedGroup ? selectedGroup.name : '请选择小组' }}
                            </span>
                        </div>
                        <img :src="chevronIcon" class="w-4 h-4 transition-transform duration-200"
                            :class="{ 'rotate-180': isDropdownOpen }" />
                    </div>

                    <!-- 下拉列表 -->
                    <transition enter-active-class="transition-all duration-200 ease-out"
                        enter-from-class="opacity-0 transform scale-95 -translate-y-2"
                        enter-to-class="opacity-100 transform scale-100 translate-y-0"
                        leave-active-class="transition-all duration-150 ease-in"
                        leave-from-class="opacity-100 transform scale-100 translate-y-0"
                        leave-to-class="opacity-0 transform scale-95 -translate-y-2">
                        <div v-if="isDropdownOpen"
                            class="absolute top-full left-0 right-0 mt-2 bg-gray-800 border border-gray-600 rounded-lg shadow-xl z-50 overflow-hidden">
                            <div v-for="group in joinedGroups" :key="group.id"
                                class="flex items-center gap-3 p-3 hover:bg-gray-700 cursor-pointer transition-colors"
                                @click="selectGroup(group)">
                                <img :src="groupIcon" class="w-5 h-5" />
                                <span class="text-white">{{ group.name }}</span>
                                <span class="text-gray-400 text-sm ml-auto">{{ group.members?.length || 1}}人</span>
                            </div>

                            <!-- 空状态 -->
                            <div v-if="joinedGroups.length === 0" class="p-4 text-center text-gray-400">
                                暂无加入的小组
                            </div>
                        </div>
                    </transition>
                </div>

                <!-- 操作按钮 -->
                <div class="flex gap-4 flex-1">
                    <div class="flex-1 p-4 bg-green-500/10 border border-green-600 rounded-lg cursor-pointer hover:bg-green-600/20 transition-colors"
                        @click="showCreateGroupDialog = true">
                        <div class="flex items-center gap-3">
                            <img :src="groupIcon" class="w-5 h-5 text-green-600" />
                            <span class="text-white font-medium">新建小组</span>
                        </div>
                    </div>
                    <div class="flex-1 p-4 bg-purple-500/10 border border-purple-500 rounded-lg cursor-pointer hover:bg-purple-500/20 transition-colors"
                        @click="showJoinGroupDialog = true">
                        <div class="flex items-center gap-3">
                            <img :src="groupIcon" class="w-5 h-5 text-purple-500" />
                            <span class="text-white font-medium">加入小组</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 小组内容区域 -->
            <div v-if="selectedGroup" class="overflow-hidden">

                <!-- Tab内容 -->
                <div class="flex gap-8 mt-4 border-b border-white/10">
                    <div class="flex-1 flex items-center h-10">
                        <div v-for="(tab, index) in tabList" class="h-full flex items-center cursor-pointer text-sm border-b
                            pb-3 border-transparent text-gray-400 hover:text-white mr-8"
                            :class="activeTabIndex === index ? 'border-white text-white' : ''"
                            @click="activeTabIndex = index"
                        >{{tab.name}}</div>
                    </div>
                    
                    <!-- 小组课程Tab的按钮 -->
                    <div v-if="activeTabIndex === 0" class="flex gap-2 items-center pb-3">
                        <t-button text="导入课程" class="!h-7" @click="importCourse" />
                        <t-button text="新建课程" color="linear-gradient(45deg, var(--color-blue-500), var(--color-purple-600))" class="!h-7" @click="createCourse" />
                    </div>
                </div>

                <!-- Tab内容区域 -->
                <div class="mt-4 flex-grow overflow-hidden">
                    <!-- 小组课程内容 -->
                    <div v-if="activeTabIndex === 0" class="h-full flex flex-col">
                        <!-- 课程操作栏 -->
                        <div class="flex shrink-0 gap-1 items-center text-white mb-4">
                            <div class="font-bold text-lg flex-1">小组课程（{{ groupCourses.length }}）</div>
                            <t-select :options="['名称', '日期', '大小']" v-model="courseState.sortType" :pre="sort" />
                            <t-input :pre="search" :suf="close"
                                :sufCss="courseState.searchText ? 'opacity-100' : 'opacity-0 pointer-events-none'"
                                @sufClick="courseState.searchText = ''"
                                v-model="courseState.searchText"
                            />
                        </div>

                        <!-- 课程网格 -->
                        <div class="flex-grow overflow-auto">
                            <template v-if="groupCourses.length">
                                <div class="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-4 pr-2">
                                    <!-- 课程卡片 -->
                                    <div v-for="(item, index) in groupCourses" :key="index"
                                        class="flex justify-center relative cursor-pointer rounded-md overflow-hidden"
                                        @click="onCourseClick(item.id)"
                                    >
                                        <t-ripple></t-ripple>
                                        <div class="relative py-2 overflow-hidden w-64 group">
                                            <!-- 课程图片区域 -->
                                            <div class="relative h-36 bg-gray-950 aspect-video rounded-md group overflow-hidden">
                                                <div class="transition-colors group-hover:bg-black/30 absolute z-10 inset-0"></div>
                                                <img :src="item.thumbnail" class="w-full h-full object-cover rounded-md">
                                                
                                                <div class="absolute left-0 top-0 flex h-full w-full p-1">
                                                    <div class="gap-2">
                                                        <t-icon-btn :icon="svgs.rename"
                                                            @click.stop="onRenameBtnClick(item)"
                                                            title="重命名"
                                                            class="opacity-0 group-hover:opacity-100"
                                                        />
                                                        <t-icon-btn :icon="svgs.bak"
                                                            @click.stop="onBackupBtnClick(item)"
                                                            title="备份"
                                                            class="opacity-0 group-hover:opacity-100"
                                                        />
                                                    </div>
                                                    <t-icon-btn :icon="courseState.selectedCourses.has(item.id) ? svgs.checked : svgs.unchecked"
                                                        class="ml-auto self-start transition-opacity"
                                                        :class="courseState.isMultiSelectMode ? '' : 'opacity-0 group-hover:opacity-100'"
                                                        @click.stop="toggleCourseSelect(item.id)"
                                                        :selected="courseState.selectedCourses.has(item.id)"
                                                        title="多选"
                                                    />
                                                </div>
                                            </div>
                                            <!-- 课程信息区域 -->
                                            <div class="pt-2 overflow-hidden"
                                                :title="`${item.name}
创建于 ${item.time}`"
                                            >
                                                <div class="text-white font-medium truncate">{{ item.name }}</div>
                                                <div class="text-gray-400 text-sm mt-0.5">{{ formatTime(item.time) }} - {{item.project.videoList.length}}个视频</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </template>
                            <div v-else class="flex items-center justify-center w-full h-full text-gray-200 text-2xl">
                                {{ courseState.searchText ? '没有找到相关课程' : '小组课程将显示在这里' }}
                            </div>
                        </div>

                        <!-- 多选操作栏 -->
                        <Transition name="slide-up">
                            <div v-if="courseState.isMultiSelectMode" 
                                class="absolute left-0 right-0 bottom-0 bg-gray-800 shadow-lg border-t border-gray-700 z-50"
                            >
                                <div class="container mx-auto px-4 py-3 flex items-center">
                                    <div class="text-white">已选择 {{ selectedCount }} 个课程</div>
                                    <div class="ml-auto flex gap-2">
                                        <t-button text="取消" @click="toggleMultiSelect" />
                                        <t-button text="删除" color="var(--color-red-600)" type="danger" @click="showDeleteDialog" />
                                    </div>
                                </div>
                            </div>
                        </Transition>
                    </div>

                    <!-- 其他Tab内容占位 -->
                    <div v-else class="flex items-center justify-center h-full text-gray-400">
                        {{ tabList[activeTabIndex].name }}功能开发中...
                    </div>
                </div>
            </div>

            <!-- 空状态 -->
            <div v-else class="pt-24 text-center">
                <img :src="groupIcon" class="w-16 h-16 mx-auto mb-4 opacity-50" />
                <h3 class="text-lg font-medium text-white mb-2">选择小组</h3>
                <p class="text-gray-400">请从上方下拉框中选择一个小组来查看内容</p>
            </div>

        <!-- 加入小组对话框 -->
        <t-dialog v-model="showJoinGroupDialog" title="加入小组" :width="400">
            <div class="p-4 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-300 mb-2">小组邀请码</label>
                    <t-input v-model="inviteCode" placeholder="请输入小组邀请码" class="w-full" />
                </div>

                <div class="flex justify-end gap-3 pt-4">
                    <t-button text="取消" color="gray" @click="showJoinGroupDialog = false" />
                    <t-button text="加入" color="forestgreen" @click="joinGroup" />
                </div>
            </div>
        </t-dialog>

        <!-- 新建小组对话框 -->
        <t-dialog v-model="showCreateGroupDialog" title="新建小组" :width="400">
            <div class="p-4 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-300 mb-2">小组名称</label>
                    <t-input v-model="newGroupName" placeholder="请输入小组名称" class="w-full" />
                </div>
                <div class="mt-4">
                    <label class="block text-sm font-medium text-gray-300 mb-2">小组描述</label>
                    <t-input v-model="newGroupDesc" placeholder="请输入小组描述" class="w-full" />
                </div>
                <div class="flex justify-end gap-3 pt-4">
                    <t-button text="取消" color="gray" @click="showCreateGroupDialog = false" />
                    <t-button text="创建" color="blue" @click="createGroup" />
                </div>
            </div>
        </t-dialog>

        <!-- 重命名对话框 -->
        <t-dialog v-model="courseState.isRenaming" title="重命名课程">
            <div class="p-4">
                <input v-model="courseState.newCourseName"
                    type="text"
                    class="w-full px-3 py-2 bg-gray-700 rounded-md text-white outline-none"
                    placeholder="请输入新的课程名称"
                    @keyup.enter="confirmRename"
                >
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="cancelRename" />
                    <t-button text="确定" type="primary" @click="confirmRename" />
                </div>
            </template>
        </t-dialog>

        <!-- 删除确认对话框 -->
        <t-dialog v-model="courseState.isDeleteDialogVisible" title="确认删除">
            <div class="p-4">
                确定要删除选中的 {{ selectedCount }} 个课程吗？此操作不可恢复。
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="cancelDelete" />
                    <t-button text="确定删除" color="var(--color-red-600)" type="danger" @click="confirmDelete" />
                </div>
            </template>
        </t-dialog>
    </div>
</template>

<script lang="ts">
import groupIcon from '@/assets/icons/group.png'
import chevronIcon from '@/assets/icons/topbar/chevron.png'
import search from '@/assets/icons/search.png'
import sort from '@/assets/icons/sort.png'
import close from '@/assets/icons/topbar/dismiss.png'
import useGroup from './composables/useGroup'

export default {
    setup() {
        // 使用useGroup composable
        const groupData = useGroup()
        
        // 加载SVG图标
        const modules = import.meta.glob(`@/assets/icons/home/*.svg`, { 
            eager: true,
            import: 'default' 
        })

        const svgs = Object
            .entries(modules as Record<string, string>)
            .reduce((acc, [path, module]) => {
                const name = path.split('/').pop()!.replace('.svg', '')
                acc[name] = module
                return acc
            }, {} as Record<string, string>)
            
        return {
            ...groupData,
            svgs,
            groupIcon,
            chevronIcon,
            search,
            sort,
            close
        }
    }
}
</script>

<style scoped>
.slide-up-enter-active,
.slide-up-leave-active {
    transition: transform 0.3s ease, opacity 0.3s ease;
}

.slide-up-enter-from {
    transform: translateY(100%);
    opacity: 0;
}

.slide-up-leave-to {
    transform: translateY(100%);
    opacity: 0;
}
</style>
