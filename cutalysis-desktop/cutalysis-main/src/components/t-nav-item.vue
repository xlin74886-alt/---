<template>
    <div class="h-6 relative overflow-hidden rounded-md shrink-0 min-w-4 cursor-pointer pointer-events-auto
        group/text-btn"
        :class="[bgCss, active ? '!bg-white/10' : '']">
    
        <t-ripple>    
            <div class="bg-transparent absolute z-10 w-full h-full rounded-b-md group-hover/text-btn:!bg-white/10 transition-colors duration-300"
                :class="[bgCss, active ? '!bg-white/10' : '']"></div>
        </t-ripple>

        <div class="relative z-20 gap-1 flex justify-center items-center select-none px-4 h-full
            text-nowrap text-gray-300 text-[0.85rem]"
            :class="[css, active ? 'font-semibold' : '']">
            <img v-if="pre" :src="pre" class="w-4.5" alt="" draggable="false" />
            {{ text }}
            <img v-if="suf" :src="suf" class="w-4" alt="" draggable="false" />
        </div>
    </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{
    text: string
    pre?: string
    suf?: string
    css?: string
    bgCss?: string
    active: boolean
}>()

</script>
<style>
</style>