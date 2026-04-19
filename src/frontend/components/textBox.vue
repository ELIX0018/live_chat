<script>
  import {mapGetters} from 'vuex'
  export default {
    computed: {
      ...mapGetters(['currentSession', 'isCurrentSessionCommunity', 'onlineUsers', 'me']),
      
      filteredUsers() {
        if (!this.userSelectorFilter) {
          return this.onlineUsers
        }
        return this.onlineUsers.filter(user => 
          user.loginName.toLowerCase().includes(this.userSelectorFilter.toLowerCase()) ||
          (user.name && user.name.toLowerCase().includes(this.userSelectorFilter.toLowerCase()))
        )
      },
      
      displayPlaceholder() {
        if (this.isTopicMode) {
          return '请输入主题内容...'
        }
        if (this.isBarrageMode) {
          return '输入弹幕内容...'
        }
        if (this.isCurrentSessionCommunity) {
          return '按 Enter 发送社群消息，@用户名 可以提醒对方'
        }
        return '按 Enter 发送，Shift+Enter 换行'
      }
    },
    data(){
      return {
        savedSelection: null,
        showColorPicker: false,
        isBold: false,
        isItalic: false,
        isBarrageMode: false,
        isTopicMode: false,
        topicTitle: '',
        currentColor: '#000000',
        showUserSelector: false,
        userSelectorFilter: '',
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
        let html = this.$refs.editor.innerHTML;
        
        html = html.replace(/<div><br><\/div>/gi, '<br>');
        
        html = html.replace(/<div>([^<]*)<\/div>/gi, function(match, content) {
          if (content === '' || content === '<br>') {
            return match;
          }
          if (content.match(/<(b|i|u|strong|em|span|a|img)[\s>]/i)) {
            return match;
          }
          return content;
        });
        
        return html;
      },
      getPlainText() {
        return this.$refs.editor.innerText.trim();
      },
      clearContent() {
        this.$refs.editor.innerHTML = '';
        this.topicTitle = '';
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
        if (this.isBarrageMode) {
          this.isTopicMode = false;
        }
      },
      toggleTopicMode(e) {
        e.preventDefault();
        this.isTopicMode = !this.isTopicMode;
        if (this.isTopicMode) {
          this.isBarrageMode = false;
        }
      },
      openUserSelector(e) {
        e.preventDefault();
        this.saveSelection();
        this.showUserSelector = !this.showUserSelector;
        this.userSelectorFilter = '';
      },
      selectUser(user) {
        this.$refs.editor.focus();
        this.restoreSelection();
        document.execCommand('insertText', false, '@' + user.loginName + ' ');
        this.saveSelection();
        this.showUserSelector = false;
      },
      sendMessage() {
        const content = this.getHtmlContent().trim();
        const plainText = this.getPlainText();
        
        if (!content.length || content === '<br>') {
          return;
        }
        
        if (this.isTopicMode) {
          if (!this.topicTitle.trim()) {
            alert('请输入主题标题');
            return;
          }
          this.$store.dispatch('sendTopic', {
            title: this.topicTitle.trim(),
            content: content
          });
          this.clearContent();
          this.isTopicMode = false;
          return;
        }
        
        if (this.isBarrageMode) {
          if (plainText) {
            this.$store.dispatch('sendBarrage', plainText);
          }
          this.clearContent();
          return;
        }
        
        if (this.isCurrentSessionCommunity) {
          this.$store.dispatch('sendCommunityMsg', content);
          this.clearContent();
          return;
        }
        
        this.$store.dispatch('sendMsg', content);
        this.clearContent();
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
        if (this.showUserSelector && !e.target.closest('.user-selector-wrapper')) {
          this.showUserSelector = false;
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
        v-if="isCurrentSessionCommunity"
        type="button"
        class="toolbar-btn" 
        :class="{ active: isTopicMode }"
        @mousedown="toggleTopicMode"
        :disabled="!currentSession"
        title="发布主题"
      >
        📝
      </button>
      
      <div v-if="isCurrentSessionCommunity" class="user-selector-wrapper">
        <button 
          type="button"
          class="toolbar-btn" 
          @mousedown="openUserSelector"
          :disabled="!currentSession"
          title="@用户"
        >
          @
        </button>
        <div v-if="showUserSelector" class="user-selector" @mousedown.stop>
          <div class="user-selector-header">
            <input 
              type="text" 
              v-model="userSelectorFilter" 
              placeholder="搜索用户..."
              class="user-search-input"
              @mousedown.stop
            />
          </div>
          <div class="user-list-dropdown">
            <div 
              v-for="user in filteredUsers"
              :key="user.loginName"
              class="user-dropdown-item"
              @click="selectUser(user)"
            >
              <img class="user-dropdown-avatar" :src="user.img" />
              <span class="user-dropdown-name">{{ user.name || user.loginName }}</span>
            </div>
            <div v-if="filteredUsers.length === 0" class="user-dropdown-empty">
              没有找到匹配的用户
            </div>
          </div>
        </div>
      </div>
      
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
        :class="{ barrage: isBarrageMode, topic: isTopicMode }"
        @click="sendMessage"
        :disabled="!currentSession"
      >
        {{ isTopicMode ? '发布主题' : (isBarrageMode ? '发送弹幕' : '发送') }}
      </button>
    </div>
    
    <div v-if="isTopicMode" class="topic-title-container">
      <input 
        type="text" 
        v-model="topicTitle" 
        placeholder="请输入主题标题..."
        class="topic-title-input"
      />
    </div>
    
    <div 
      ref="editor"
      class="editor"
      :class="{ disabled: !currentSession }"
      contenteditable="true"
      :placeholder="displayPlaceholder"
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
    
    &.has-topic-title {
      height: 190px;
    }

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
      
      .user-selector-wrapper {
        position: relative;
        
        .user-selector {
          position: absolute;
          top: 100%;
          left: 0;
          margin-top: 4px;
          background: #fff;
          border: 1px solid #ddd;
          border-radius: 4px;
          box-shadow: 0 3px 10px rgba(0,0,0,0.2);
          z-index: 9999;
          width: 200px;
          max-height: 300px;
          display: flex;
          flex-direction: column;
          
          .user-selector-header {
            padding: 8px;
            border-bottom: 1px solid #eee;
            
            .user-search-input {
              width: 100%;
              padding: 6px 8px;
              border: 1px solid #ddd;
              border-radius: 3px;
              font-size: 12px;
              outline: none;
              
              &:focus {
                border-color: #19beaa;
              }
            }
          }
          
          .user-list-dropdown {
            max-height: 200px;
            overflow-y: auto;
            
            .user-dropdown-item {
              display: flex;
              align-items: center;
              padding: 8px 12px;
              cursor: pointer;
              transition: background-color 0.15s;
              
              &:hover {
                background-color: #f5f5f5;
              }
              
              .user-dropdown-avatar {
                width: 24px;
                height: 24px;
                border-radius: 3px;
                margin-right: 8px;
              }
              
              .user-dropdown-name {
                font-size: 12px;
                color: #333;
              }
            }
            
            .user-dropdown-empty {
              padding: 16px;
              text-align: center;
              font-size: 12px;
              color: #999;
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
        
        &.topic {
          background-color: #3498db;

          &:hover:not(:disabled) {
            background-color: #2980b9;
          }

          &:active:not(:disabled) {
            background-color: #1f618d;
          }
        }
      }
    }
    
    .topic-title-container {
      padding: 8px 12px;
      border-bottom: 1px solid #eee;
      background-color: #fafafa;
      
      .topic-title-input {
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-size: 13px;
        outline: none;
        
        &:focus {
          border-color: #19beaa;
        }
        
        &::placeholder {
          color: #999;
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
