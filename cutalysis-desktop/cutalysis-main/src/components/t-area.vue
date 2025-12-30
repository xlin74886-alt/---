<template>
    <div
        class="overflow-hidden"
        ref="area"
        contenteditable="plaintext-only"
        style="scrollbar-width: none;"
        @focus="onFocus"
        @input="onInput"
        @keydown="onKeydown"
        @blur="onBlur"
    ></div>
</template>
<script setup lang="ts">
import { useTemplateRef, onMounted } from 'vue'

const area = useTemplateRef<HTMLDivElement>('area')

const props = defineProps<{
    value: string
}>()

const emit = defineEmits<{
    'update:value': [string]
    'blur': []
}>()

onMounted(() => {
    console.log(props.value, props.value || '')
    if (area.value) {
        area.value.innerText = props.value || ''
        const range = document.createRange();          // 创建一个新的Range对象
        const selection = window.getSelection()!;     // 获取当前Selection对象
        range.selectNodeContents(area.value);            // 选中元素的所有内容
        range.collapse(false);                        // 将Range折叠到末尾（false表示末尾）
        selection.removeAllRanges();                 // 清除现有选区
        selection.addRange(range);                    // 添加新的Range到选区
        area.value.focus();    
    }
})

function onBlur() {
    window.removeEventListener('paste', doPaste);
    emit('blur')
}

function onInput() {
    const text = area.value?.innerText || ''
    if (text === '\n') {
        area.value!.innerText = ""
        emit('update:value', '')
    } else {
        emit('update:value', text)
    }
}

function onFocus() {
    window.addEventListener('paste', doPaste);
}

function onKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
        if (e.shiftKey || e.ctrlKey) {
            mockKeyDown(13)
        }
        else {
            e.preventDefault()
        }
    }
}

//粘贴事件
function doPaste(e: ClipboardEvent) {
    e.preventDefault();
    const paste = (e.clipboardData || (window as any).clipboardData).getData('text/plain');
    var newNode = document.createTextNode(paste);
    const selection = window.getSelection()!;
    const range = selection.getRangeAt(0);
    // 删除当前选中的内容（如果有）
    if (!range.collapsed) {
        range.deleteContents()
    }
    // 在当前光标位置插入新节点
    range.insertNode(newNode)
    // 将光标移动到新节点的末尾
    range.setStartAfter(newNode)
    range.collapse(true);
    // 更新selection状态
    selection.removeAllRanges()
    selection.addRange(range)
    // 更新组件变量
    onInput()
}

//模拟按键
function mockKeyDown(code: number) {
    area.value?.dispatchEvent(new KeyboardEvent('keydown', {
        bubbles: true, cancelable: true, keyCode: code
    }))
}
</script>