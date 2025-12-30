<template>
    <div class="flex-grow p-4 gap-4 flex flex-col justify-start h-full relative">
        <div class="flex shrink-0 gap-1 items-center text-white">
            <div class="font-bold text-xl flex-1">课程（{{ courses.length }}）</div>
            <t-select :options="['名称', '日期', '大小']" v-model="state.sortType" :pre="sort" />
            <t-input :pre="search" :suf="close"
                :sufCss="state.searchText ? 'opacity-100' : 'opacity-0 pointer-events-none'"
                @sufClick="state.searchText = ''"
                v-model="state.searchText"
            />
            <!-- <t-button text="导入" class="!h-7"></t-button> -->
        </div>

        <div class="flex-grow overflow-auto">
            <template v-if="courses.length">
                <div class="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]
                    gap-4 pr-2">
                    <!-- 课程卡片 -->
                    <div v-for="(item, index) in courses" :key="index"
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
                                        <t-icon-btn :icon="item.favorite ? svgs.stared : svgs.star"
                                            @click.stop="toggleFavorite(item.id)"
                                            title="收藏"
                                            class="transition-opacity"
                                            :class="item.favorite ? '' : 'opacity-0 group-hover:opacity-100'"
                                        />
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
                                    <t-icon-btn :icon="state.selectedCourses.has(item.id) ? svgs.checked : svgs.unchecked"
                                        class="ml-auto self-start transition-opacity"
                                        :class="state.isMultiSelectMode ? '' : 'opacity-0 group-hover:opacity-100'"
                                        @click.stop="toggleCourseSelect(item.id)"
                                        :selected="state.selectedCourses.has(item.id)"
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
                {{ state.searchText ? '没有找到相关课程' : '创建的课程将显示在这里' }}
            </div>
        </div>

        <!-- 多选操作栏 -->
        <Transition name="slide-up">
            <div v-if="state.isMultiSelectMode" 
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

    <!-- 重命名对话框 -->
    <t-dialog v-model="state.isRenaming" title="重命名课程">
        <div class="p-4">
            <input v-model="state.newCourseName"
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
    <t-dialog v-model="state.isDeleteDialogVisible" title="确认删除">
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
</template>
<script lang="ts">
import search from '@/assets/icons/search.png'
import chevron from '@/assets/icons/topbar/chevron.png'
import sort from '@/assets/icons/sort.png'
import close from '@/assets/icons/topbar/dismiss.png'
import useMain from './useMain';

export default {
    setup() {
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
            ...useMain(),
            svgs,
            search,
            chevron,
            sort,
            close,
        }
    }
}
</script>
<style lang="">
    
</style>