<template>
    <div class="py-1 px-2 gap-2 text-sm bg-gray-700 relative
        flex items-center rounded-md cursor-pointer"
        @click.stop="isOpen = !isOpen"
    >
        <t-ripple class="rounded-md"></t-ripple>
        <img v-if="pre" :src="pre" class="w-5 h-5">
        {{ typeof modelValue === 'string' ? modelValue : modelValue.name }}
        <img :src="chevron" class="w-4 h-4" :class="isOpen ? 'rotate-180' : ''">
        <div v-if="isOpen" class="absolute z-50 shadow-xl bg-gray-700 top-7.5 left-0 rounded-b-md w-full overflow-hidden" @click.stop>
            <div v-for="option in props.options" :key="typeof option === 'string' ? option : option.name"
                class="w-full py-1 px-2 hover:bg-white/10"
                @click="onOptionClick(option)"
            >{{ typeof option === 'string' ? option : option.name }}</div>
        </div>
    </div>
</template>

<script setup lang="ts">
import chevron from '@/assets/icons/topbar/chevron.png'
import { useBus } from '@/store/useBus';
import { ref } from 'vue';
import type { Option } from '@/models/common/Option';

const modelValue = defineModel<string | Option>({ required: true })

const props = defineProps<{
    pre?: string
    options: Option[] | string[]
}>()

const emit = defineEmits<{
    change: [string | Option]
}>()

const isOpen = ref(false)

function onOptionClick(option: string | Option) {
    isOpen.value = false
    modelValue.value = option
    emit('change', option)
}

useBus().on('globalClick', (id) => {
    if (id !== 'select') {
        isOpen.value = false
    }
})
</script>

<style scoped>
</style>