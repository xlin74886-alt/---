<template>
    <div class="h-full overflow-y-auto p-4 gap-4 flex flex-col justify-start flex-grow">
        <!-- 顶部空间信息区域 -->
        <div class="flex items-start">
            <h1 class="text-xl font-bold text-white">
                我的空间
            </h1>
        </div>

        <!-- 空间使用情况显示 -->
        <div class="flex gap-4">
            <!-- 存储空间信息 -->
            <div class="flex-3 border rounded-lg p-6" 
                :class="[
                    usagePercentage < 60 ? 'bg-green-600/5 border-green-600' : 
                    usagePercentage < 80 ? 'bg-yellow-500/5 border-yellow-500' : 
                    'bg-red-500/5 border-red-500'
                ]"
            >
                <div class="flex items-center justify-between mb-4">
                    <div class="flex items-center gap-3">
                        <img :src="storageIcon" class="w-6 h-6" />
                        <h2 class="text-lg font-semibold text-white">存储容量</h2>
                    </div>
                    <div class="text-right">
                        <div class="text-white font-medium">{{ formatSize(usedSpace) }} / {{ formatSize(totalSpace) }}</div>
                        <div class="text-gray-400 text-sm">{{ usagePercentage }}% 已使用</div>
                    </div>
                </div>
                
                <!-- 进度条 -->
                <div class="w-full bg-gray-700 rounded-full h-3 mb-2">
                    <div 
                        class="h-3 rounded-full transition-all duration-300 ease-out"
                        :class="progressBarColor"
                        :style="{ width: `${usagePercentage}%` }"
                    ></div>
                </div>
                
                <!-- 空间状态提示和升级容量 -->
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2 text-sm">
                        <div 
                            class="w-2 h-2 rounded-full"
                            :class="statusDotColor"
                        ></div>
                        <span :class="statusTextColor">{{ spaceStatusText }}</span>
                    </div>
                    <div class="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" @click="upgradeStorage">
                        <span class="text-sm text-amber-400">升级容量</span>
                        <img :src="chevron" class="w-4 h-4 -rotate-90" />
                    </div>
                </div>
            </div>

            <!-- 右侧操作按钮 -->
            <div class="flex flex-1 flex-col gap-3 min-w-0">
                <div class="flex-1 bg-blue-600/10 border border-blue-600 rounded-lg cursor-pointer hover:bg-blue-600/20 transition-colors
                    flex items-center gap-3 px-4"
                    @click="openUploadDialog"
                >
                    <img :src="uploadIcon" class="w-5 h-5 text-blue-600" />
                    <span class="text-white font-medium">上传课程</span>
                </div>
                <div class="flex-1 bg-purple-600/10 border border-purple-600 rounded-lg cursor-pointer hover:bg-purple-600/20 transition-colors
                    flex items-center gap-3 px-4"
                    @click="refreshFiles"
                >
                    <img :src="refreshIcon" class="w-5 h-5 text-purple-600" />
                    <span class="text-white font-medium">刷新空间</span>
                </div>
            </div>
        </div>

        <!-- 文件列表区域 -->
        <div class="flex-1 flex flex-col overflow-hidden">
            <!-- 文件操作栏 -->
            <div class="flex shrink-0 gap-1 items-center text-white mb-4">
                <div class="font-bold text-lg flex-1">云端课程（{{ videoFiles.length }}）</div>
                <t-select :options="['名称', '日期', '大小']" v-model="fileState.sortType" :pre="sort" />
                <t-input :pre="search" :suf="close"
                    :sufCss="fileState.searchText ? 'opacity-100' : 'opacity-0 pointer-events-none'"
                    @sufClick="fileState.searchText = ''"
                    v-model="fileState.searchText"
                />
            </div>

            <!-- 文件列表 -->
            <div class="flex-1 overflow-y-auto">
                <template v-if="filteredFiles.length">
                    <div class="flex flex-col gap-2">
                        <!-- 文件项 -->
                        <div v-for="(file, index) in filteredFiles" :key="index"
                            class="flex items-center gap-4 p-3 bg-gray-800/50 rounded-lg cursor-pointer hover:bg-gray-800 transition-colors relative group"
                            @click="onFileClick(file.id)"
                        >
                            <t-ripple></t-ripple>
                            <!-- 缩略图 -->
                            <div class="relative w-32 h-20 bg-gray-950 rounded overflow-hidden flex-shrink-0">
                                <img :src="file.thumbnail" class="w-full h-full object-cover">
                                <div class="absolute bottom-1 right-1 bg-black/50 backdrop-blur-sm px-1.5 py-0.5 rounded text-xs text-white">
                                    {{ formatDuration(file.duration) }}
                                </div>
                            </div>

                            <!-- 文件信息 -->
                            <div class="flex-grow min-w-0">
                                <div class="text-white font-medium truncate">{{ file.name }}</div>
                                <div class="text-gray-400 text-sm mt-1 flex items-center gap-3">
                                    <span>{{ formatTime(file.uploadTime) }}</span>
                                    <span>{{ formatSize(file.size) }}</span>
                                    <span class="uppercase">{{ file.format }}</span>
                                </div>
                            </div>

                            <!-- 操作按钮 -->
                            <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <t-icon-btn :icon="fileState.selectedFiles.has(file.id) ? svgs.checked : svgs.unchecked"
                                    :class="fileState.isMultiSelectMode ? 'opacity-100' : ''"
                                    @click.stop="toggleFileSelect(file.id)"
                                    :selected="fileState.selectedFiles.has(file.id)"
                                    title="多选"
                                />
                            </div>
                        </div>
                    </div>
                </template>
                <div v-else class="flex items-center justify-center w-full h-full text-gray-200 text-2xl">
                    {{ fileState.searchText ? '没有找到相关文件' : '暂无课程文件' }}
                </div>
            </div>

            <!-- 多选操作栏 -->
            <Transition name="slide-up">
                <div v-if="fileState.isMultiSelectMode" 
                    class="absolute left-0 right-0 bottom-0 bg-gray-800 shadow-lg border-t border-gray-700 z-50"
                    style="margin: 0 1rem 1rem 1rem;"
                >
                    <div class="flex items-center justify-between px-4 py-3">
                        <div class="text-white">已选择 {{ selectedFilesCount }} 个文件</div>
                        <div class="flex gap-2">
                            <t-button text="取消" @click="toggleMultiSelect" />
                            <t-button text="删除" color="var(--color-red-600)" type="danger" @click="showDeleteDialog" />
                        </div>
                    </div>
                </div>
            </Transition>
        </div>

        <!-- 上传文件对话框 -->
        <t-dialog v-model="showUploadDialog" title="上传课程" :width="600">
            <div class="p-4">
                <!-- 本地课程列表 -->
                <div class="mb-4" :class="{ 'opacity-50 pointer-events-none': isUploading }">
                    <h3 class="text-white font-medium mb-3">本地课程</h3>
                    <div class="max-h-60 overflow-y-auto space-y-2">
                        <div v-for="course in localCourses" :key="course.id"
                            class="flex items-center gap-3 p-3 bg-slate-800/10 border-white/10 border rounded-lg relative"
                            :class="{ 'opacity-60': course.isUploaded }"
                        >
                            <!-- 缩略图 -->
                            <div class="relative w-16 h-12 bg-gray-950 rounded overflow-hidden flex-shrink-0">
                                <img :src="course.thumbnail" 
                                     class="w-full h-full object-cover">
                                <div class="absolute bottom-1 right-1 bg-black/50 backdrop-blur-sm px-1 py-0.5 rounded text-xs text-white">
                                    {{ formatCourseDuration(course.duration) }}
                                </div>
                            </div>

                            <!-- 课程信息 -->
                            <div class="flex-1 min-w-0">
                                <div class="text-white font-medium truncate">{{ course.courseName }}</div>
                                <div class="text-gray-400 text-sm mt-1 flex items-center gap-3">
                                    <span>{{ formatSize(course.size) }}</span>
                                    <span>{{ course.videoCount }} 个视频</span>
                                    <span class="uppercase">{{ course.format }}</span>
                                    <span v-if="course.isUploaded" class="text-green-400 text-xs">已上传</span>
                                </div>
                            </div>

                            <!-- Checkbox -->
                            <div class="flex items-center">
                                <input 
                                    type="checkbox" 
                                    :id="course.id"
                                    :checked="course.isSelected"
                                    :disabled="course.isUploaded || isUploading"
                                    @change="toggleLocalCourseSelection(course.id)"
                                    class="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500 focus:ring-2"
                                >
                                <label :for="course.id" class="sr-only">选择课程</label>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 选择统计 -->
                <div class="flex items-center justify-between text-sm text-gray-400">
                    <span>已选择 {{ localCourses.filter(c => c.isSelected && !c.isUploaded).length }} 个课程</span>
                    <span>总大小: {{ formatSize(localCourses.filter(c => c.isSelected && !c.isUploaded).reduce((sum, c) => safeAdd(sum, c.size), 0)) }}</span>
                </div>
            </div>
            <template #footer>
                <div class="flex justify-end gap-2">
                    <t-button text="取消" @click="showUploadDialog = false" :disabled="isUploading" />
                    <t-button 
                        text="确认上传" 
                        color="blue" 
                        @click="confirmUploadLocalCourses" 
                        :disabled="!localCourses.some(c => c.isSelected && !c.isUploaded) || isUploading"
                    />
                </div>
            </template>
        </t-dialog>

        <!-- 删除确认对话框 -->
        <t-dialog v-model="fileState.isDeleteDialogVisible" title="确认删除">
            <div class="p-4">
                确定要删除选中的 {{ selectedFilesCount }} 个文件吗？此操作不可恢复。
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
import { ref, onMounted } from 'vue'
import { useSpace } from '@/pages/home/space/useSpace'
import storageIcon from '@/assets/icons/storage.svg'
import uploadIcon from '@/assets/icons/upload.svg'
import refreshIcon from '@/assets/icons/refresh.svg'
import search from '@/assets/icons/search.png'
import sort from '@/assets/icons/sort.png'
import close from '@/assets/icons/topbar/dismiss.png'
import chevron from '@/assets/icons/topbar/chevron.png'

export default {
    setup() {
        // 模板引用
        const fileInput = ref<HTMLInputElement>()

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

        // 获取useSpace的返回值
        const spaceMethods = useSpace()

        // 页面加载时初始化空间数据
        onMounted(() => {
            spaceMethods.initializeSpace()
        })

        return {
            ...spaceMethods,
            fileInput,
            
            // 图标
            svgs,
            storageIcon,
            uploadIcon,
            refreshIcon,
            search,
            sort,
            close,
            chevron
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
