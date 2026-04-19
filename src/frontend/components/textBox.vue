<script>
  import {mapGetters} from 'vuex'
  export default {
    computed: {
      ...mapGetters(['currentSession'])
    },
    data(){
      return {
        savedSelection: null,
        showColorPicker: false,
        isBold: false,
        isItalic: false,
        isBarrageMode: false,
        currentColor: '#000000',
        colorOptions: [
          { name: '黑色', value: '#000000' },
          { name: '红色', value: '#ff0000' },
          { name: '绿色', value: '#008000' },
          { name: '蓝色', value: '#0000ff' },
          { name: '黄色', value: '#ffd700' },
          { name: '紫色', value: '#800080' },
          { name: '青色', value: '#008080' },
          { name: '橙色', value: '#ff8c00' },
          { name: '粉色', value: '#ff69b4' },
          { name: '灰色', value: '#808080' },
          { name: '深灰', value: '#2f2f2f' },
          { name: '深红', value: '#8b0000' },
          { name: '深绿', value: '#006400' },
          { name: '深蓝', value: '#00008b' },
          { name: '棕色', value: '#8b4513' },
        ]
      }
    },
    methods: {
      saveSelection() {
        if (window.getSelection) {
          var sel = window.getSelection();
          if (sel.getRangeAt && sel.rangeCount) {
            this.savedSelection = sel.getRangeAt(0).cloneRange();
          }
        }
      },
      restoreSelection() {
        if (this.savedSelection) {
          if (window.getSelection) {
            var sel = window.getSelection();
            sel.removeAllRanges();
            try {
              sel.addRange(this.savedSelection);
            } catch (e) {
              console.log('Restore selection error:', e);
            }
          }
        }
      },
      checkFormatState() {
        this.isBold = document.queryCommandState('bold');
        this.isItalic = document.queryCommandState('italic');
      },
      toggleBold(e) {
        e.preventDefault();
        this.$refs.editor.focus();
        document.execCommand('bold', false, null);
        this.saveSelection();
        this.checkFormatState();
      },
      toggleItalic(e) {
        e.preventDefault();
        this.$refs.editor.focus();
        document.execCommand('italic', false, null);
        this.saveSelection();
        this.checkFormatState();
      },
      applyColor(color, e) {
        e.preventDefault();
        this.currentColor = color;
        this.$refs.editor.focus();
        this.restoreSelection();
        document.execCommand('styleWithCSS', false, true);
        document.execCommand('foreColor', false, color);
        document.execCommand('styleWithCSS', false, false);
        this.showColorPicker = false;
        this.saveSelection();
      },
      openColorPicker(e) {
        e.preventDefault();
        this.saveSelection();
        this.showColorPicker = !this.showColorPicker;
      },
      getHtmlContent() {
        return this.$refs.editor.innerHTML;
      },
      getPlainText() {
        return this.$refs.editor.innerText.trim();
      },
      clearContent() {
        this.$refs.editor.innerHTML = '';
      },
      insertLink(e) {
        e.preventDefault();
        this.$refs.editor.focus();
        this.restoreSelection();
        document.execCommand('insertText', false, '${}');
        this.saveSelection();
      },
      insertImage(e) {
        e.preventDefault();
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (event) => {
          const file = event.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
              const imageData = e.target.result;
              this.$refs.editor.focus();
              document.execCommand('insertImage', false, imageData);
              this.saveSelection();
            };
            reader.readAsDataURL(file);
          }
        };
        input.click();
      },
      toggleBarrageMode(e) {
        e.preventDefault();
        this.isBarrageMode = !this.isBarrageMode;
      },
      sendMessage() {
        const content = this.getHtmlContent().trim();
        const plainText = this.getPlainText();
        if (content.length && content !== '<br>') {
          if (this.isBarrageMode) {
            if (plainText) {
              this.$store.dispatch('sendBarrage', plainText);
            }
          } else {
            this.$store.dispatch('sendMsg', content);
          }
          this.clearContent();
        }
      },
      onKeyup (e) {
        if (e.keyCode === 13 && !e.shiftKey) {
          e.preventDefault();
          this.sendMessage();
        }
      },
      onEditorClick() {
        this.checkFormatState();
      },
      onEditorKeyup() {
        this.checkFormatState();
      },
      onDocumentClick(e) {
        if (this.showColorPicker && !e.target.closest('.color-picker-wrapper')) {
          return;
        }
        if (this.showColorPicker && !e.target.closest('.toolbar-btn')) {
          return;
        }
        if (this.showColorPicker && !e.target.closest('.color-picker-wrapper')) {
          this.showColorPicker = false;
        }
      }
    },
    mounted() {
      document.addEventListener('click', this.onDocumentClick);
    },
    beforeDestroy() {
      document.removeEventListener('click', this.onDocumentClick);
    }
  };
</script>

<template>
  <div class="text-box-container">
    <div class="toolbar">
      <button 
        type="button"
        class="toolbar-btn" 
        :class="{ active: isBold }"
        @mousedown="toggleBold"
        :disabled="!currentSession"
        title="粗体 (Ctrl+B)"
      >
        <strong>B</strong>
      </button>
      <button 
        type="button"
        class="toolbar-btn" 
        :class="{ active: isItalic }"
        @mousedown="toggleItalic"
        :disabled="!currentSession"
        title="斜体 (Ctrl+I)"
      >
        <em>I</em>
      </button>
      <div class="color-picker-wrapper">
        <button 
          type="button"
          class="toolbar-btn color-btn" 
          @mousedown="openColorPicker"
          :disabled="!currentSession"
          title="字体颜色"
        >
          <span class="color-box" :style="{ backgroundColor: currentColor }"></span>
          <span class="color-arrow">▼</span>
        </button>
        <div v-if="showColorPicker" class="color-picker" @mousedown.stop>
          <div 
            v-for="color in colorOptions"
            :key="color.value"
            class="color-option"
            :style="{ backgroundColor: color.value }"
            :title="color.name"
            @mousedown="applyColor(color.value, $event)"
          ></div>
        </div>
      </div>
      <button 
        type="button"
        class="toolbar-btn" 
        @mousedown="insertLink"
        :disabled="!currentSession"
        title="插入链接"
      >
        🔗
      </button>
      <button 
        type="button"
        class="toolbar-btn" 
        @mousedown="insertImage"
        :disabled="!currentSession"
        title="插入图片"
      >
        🖼️
      </button>
      <button 
        type="button"
        class="toolbar-btn" 
        :class="{ active: isBarrageMode }"
        @mousedown="toggleBarrageMode"
        :disabled="!currentSession"
        title="弹幕模式"
      >
        🎬
      </button>
      <div class="toolbar-spacer"></div>
      <button 
        type="button"
        class="send-btn" 
        :class="{ barrage: isBarrageMode }"
        @click="sendMessage"
        :disabled="!currentSession"
      >
        {{ isBarrageMode ? '发送弹幕' : '发送' }}
      </button>
    </div>
    <div 
      ref="editor"
      class="editor"
      :class="{ disabled: !currentSession }"
      contenteditable="true"
      placeholder="按 Enter 发送，Shift+Enter 换行"
      @keyup="onKeyup"
      @click="onEditorClick"
      @mouseup="onEditorClick"
    ></div>
  </div>
</template>

<style lang="less" scoped>
  .text-box-container {
    height: 160px;
    border-top: solid 1px #ddd;
    display: flex;
    flex-direction: column;
    background-color: #fff;

    .toolbar {
      display: flex;
      align-items: center;
      padding: 6px 12px;
      border-bottom: 1px solid #eee;
      background-color: #f8f9fa;
      flex-wrap: nowrap;
      overflow-x: visible;
      position: relative;
      z-index: 10;

      .toolbar-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 28px;
        margin-right: 4px;
        border: 1px solid #d0d0d0;
        border-radius: 3px;
        background-color: #fff;
        cursor: pointer;
        font-size: 13px;
        transition: all 0.15s;

        &:hover:not(:disabled) {
          background-color: #e9ecef;
          border-color: #b0b0b0;
        }

        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        &.active {
          background-color: #19beaa;
          color: #fff;
          border-color: #19beaa;
        }

        strong, em {
          font-size: 15px;
          font-weight: bold;
        }
      }

      .color-picker-wrapper {
        position: relative;

        .color-btn {
          width: auto;
          padding: 0 6px;

          .color-box {
            width: 16px;
            height: 16px;
            border-radius: 2px;
            border: 1px solid #ccc;
          }

          .color-arrow {
            font-size: 9px;
            margin-left: 2px;
            color: #666;
          }
        }

        .color-picker {
          position: absolute;
          top: 100%;
          left: 0;
          margin-top: 4px;
          padding: 8px;
          background: #fff;
          border: 1px solid #ddd;
          border-radius: 4px;
          box-shadow: 0 3px 10px rgba(0,0,0,0.2);
          z-index: 9999;
          display: flex;
          flex-wrap: wrap;
          width: 160px;

          .color-option {
            width: 22px;
            height: 22px;
            margin: 3px;
            border-radius: 3px;
            cursor: pointer;
            border: 1px solid #ddd;
            transition: transform 0.1s, box-shadow 0.1s;

            &:hover {
              transform: scale(1.2);
              box-shadow: 0 0 4px rgba(0,0,0,0.3);
            }
          }
        }
      }

      .toolbar-spacer {
        flex: 1;
      }

      .send-btn {
        padding: 6px 20px;
        font-size: 13px;
        border: none;
        border-radius: 4px;
        background-color: #19beaa;
        color: #fff;
        cursor: pointer;
        transition: all 0.2s;

        &:hover:not(:disabled) {
          background-color: #15a08f;
        }

        &:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        &:active:not(:disabled) {
          background-color: #128a7c;
        }

        &.barrage {
          background-color: #e74c3c;

          &:hover:not(:disabled) {
            background-color: #c0392b;
          }

          &:active:not(:disabled) {
            background-color: #a93226;
          }
        }
      }
    }

    .editor {
      flex: 1;
      padding: 10px 12px;
      width: 100%;
      border: none;
      outline: none;
      font-family: "Microsoft Yahei", Arial, sans-serif;
      font-size: 14px;
      resize: none;
      overflow-y: auto;
      min-height: 70px;
      line-height: 1.5;
      color: #333;

      &.disabled {
        background-color: #f5f5f5;
        color: #999;
        cursor: not-allowed;
      }

      &:empty:before {
        content: attr(placeholder);
        color: #999;
        pointer-events: none;
      }

      &:focus:before {
        content: none;
      }

      ::selection {
        background-color: #b4d5fe;
      }
    }
  }
</style>
