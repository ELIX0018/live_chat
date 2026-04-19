<script>
  import {mapGetters, mapMutations, mapActions} from 'vuex'
  export default {
    computed: {
      ...mapGetters(['currentTopic', 'me', 'onlineUsers', 'showTopicDetail']),
      
      filteredUsers() {
        if (!this.userSelectorFilter) {
          return this.onlineUsers
        }
        return this.onlineUsers.filter(user => 
          user.loginName.toLowerCase().includes(this.userSelectorFilter.toLowerCase()) ||
          (user.name && user.name.toLowerCase().includes(this.userSelectorFilter.toLowerCase()))
        )
      }
    },
    data(){
      return {
        replyContent: '',
        showColorPicker: false,
        isBold: false,
        isItalic: false,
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
        ]
      }
    },
    filters: {
      time (date) {
        if (typeof date === 'string') {
          date = new Date(date);
        }
        return date.getHours() + ':' + date.getMinutes();
      },
      fullDate(date) {
        if (typeof date === 'string') {
          date = new Date(date);
        }
        return date.getFullYear() + '-' + 
               (date.getMonth() + 1).toString().padStart(2, '0') + '-' + 
               date.getDate().toString().padStart(2, '0') + ' ' + 
               date.getHours().toString().padStart(2, '0') + ':' + 
               date.getMinutes().toString().padStart(2, '0');
      }
    },
    methods: {
      ...mapMutations(['hideTopicDetail', 'showProfile']),
      ...mapActions(['sendTopicReply']),
      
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
      sendReply() {
        const content = this.getHtmlContent().trim();
        if (!content.length || content === '<br>') {
          return;
        }
        
        this.$store.dispatch('sendTopicReply', {
          topicId: this.currentTopic.id,
          content: content
        });
        this.clearContent();
      },
      onKeyup (e) {
        if (e.keyCode === 13 && !e.shiftKey) {
          e.preventDefault();
          this.sendReply();
        }
      },
      onEditorClick() {
        this.checkFormatState();
      },
      onDocumentClick(e) {
        if (this.showColorPicker && !e.target.closest('.color-picker-wrapper')) {
          this.showColorPicker = false;
        }
        if (this.showUserSelector && !e.target.closest('.user-selector-wrapper')) {
          this.showUserSelector = false;
        }
      },
      formatContent(content) {
        if (!content) return content;
        
        let formattedContent = content;
        
        const linkPattern = /\$\{(https?:\/\/[^\s\}]+)\}/g;
        formattedContent = formattedContent.replace(linkPattern, '<a href="$1" target="_blank" class="message-link">$1</a>');
        
        const mentionPattern = /@(\w+)/g;
        formattedContent = formattedContent.replace(mentionPattern, '<span class="mention-tag">@$1</span>');
        
        return formattedContent;
      },
      onClickAvatar(isSelf, item) {
        if (isSelf) {
          this.showProfile({
            user: this.me,
            isEditing: true
          })
        } else if (item && item.from) {
          const otherUser = this.onlineUsers.find(u => u.loginName === item.from)
          if (otherUser) {
            this.showProfile({
              user: otherUser,
              isEditing: false
            })
          }
        }
      },
      closeTopic() {
        this.hideTopicDetail()
        this.clearContent()
      }
    },
    mounted() {
      document.addEventListener('click', this.onDocumentClick);
    },
    beforeDestroy() {
      document.removeEventListener('click', this.onDocumentClick);
    }
  }
</script>

<template>
  <div class="topic-detail-overlay" v-if="showTopicDetail && currentTopic">
    <div class="topic-detail-container">
      <div class="topic-header">
        <h2 class="topic-title-text">{{ currentTopic.title }}</h2>
        <button class="close-btn" @click="closeTopic">×</button>
      </div>
      
      <div class="topic-meta">
        <img class="topic-author-avatar" :src="currentTopic.fromImg" @click="onClickAvatar(false, currentTopic)"/>
        <span class="topic-author-name">{{ currentTopic.fromName || currentTopic.from }}</span>
        <span class="topic-date">{{ currentTopic.date | fullDate }}</span>
      </div>
      
      <div class="topic-content" v-html="formatContent(currentTopic.content)"></div>
      
      <div class="replies-section">
        <div class="replies-header">
          <span class="replies-title">回复 ({{ currentTopic.replies ? currentTopic.replies.length : 0 }})</span>
        </div>
        
        <div class="replies-list">
          <div v-if="!currentTopic.replies || currentTopic.replies.length === 0" class="no-replies">
            暂无回复，快来抢沙发吧！
          </div>
          
          <div v-for="reply in currentTopic.replies" :key="reply.id" class="reply-item" :class="{ self: reply.self || reply.from === me.loginName }">
            <img 
              class="reply-avatar" 
              :src="reply.self || reply.from === me.loginName ? me.img : reply.fromImg"
              @click="onClickAvatar(reply.self || reply.from === me.loginName, reply)"
            />
            <div class="reply-content-wrapper">
              <div class="reply-header">
                <span class="reply-author">{{ reply.fromName || reply.from }}</span>
                <span class="reply-time">{{ reply.date | time }}</span>
              </div>
              <div class="reply-text" v-html="formatContent(reply.content)"></div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="reply-editor-container">
        <div class="reply-toolbar">
          <button 
            type="button"
            class="toolbar-btn" 
            :class="{ active: isBold }"
            @mousedown="toggleBold"
            title="粗体 (Ctrl+B)"
          >
            <strong>B</strong>
          </button>
          <button 
            type="button"
            class="toolbar-btn" 
            :class="{ active: isItalic }"
            @mousedown="toggleItalic"
            title="斜体 (Ctrl+I)"
          >
            <em>I</em>
          </button>
          <div class="color-picker-wrapper">
            <button 
              type="button"
              class="toolbar-btn color-btn" 
              @mousedown="openColorPicker"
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
          
          <div class="user-selector-wrapper">
            <button 
              type="button"
              class="toolbar-btn" 
              @mousedown="openUserSelector"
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
          
          <div class="toolbar-spacer"></div>
          <button 
            type="button"
            class="send-reply-btn" 
            @click="sendReply"
          >
            发送回复
          </button>
        </div>
        
        <div 
          ref="editor"
          class="reply-editor"
          contenteditable="true"
          placeholder="输入回复内容，按 Enter 发送，Shift+Enter 换行..."
          @keyup="onKeyup"
          @click="onEditorClick"
          @mouseup="onEditorClick"
        ></div>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
  .topic-detail-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  }
  
  .topic-detail-container {
    width: 600px;
    max-height: 80vh;
    background-color: #fff;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }
  
  .topic-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    border-bottom: 1px solid #eee;
    
    .topic-title-text {
      font-size: 16px;
      font-weight: bold;
      color: #333;
      margin: 0;
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    
    .close-btn {
      width: 28px;
      height: 28px;
      border: none;
      background-color: #f5f5f5;
      border-radius: 50%;
      font-size: 18px;
      color: #999;
      cursor: pointer;
      display: flex;
      justify-content: center;
      align-items: center;
      transition: all 0.2s;
      
      &:hover {
        background-color: #e0e0e0;
        color: #666;
      }
    }
  }
  
  .topic-meta {
    display: flex;
    align-items: center;
    padding: 12px 20px;
    
    .topic-author-avatar {
      width: 32px;
      height: 32px;
      border-radius: 3px;
      cursor: pointer;
      transition: transform 0.2s;
      
      &:hover {
        transform: scale(1.1);
      }
    }
    
    .topic-author-name {
      margin-left: 10px;
      font-size: 13px;
      color: #19beaa;
      cursor: pointer;
      
      &:hover {
        text-decoration: underline;
      }
    }
    
    .topic-date {
      margin-left: 12px;
      font-size: 11px;
      color: #999;
    }
  }
  
  .topic-content {
    padding: 0 20px 16px;
    font-size: 14px;
    line-height: 1.6;
    color: #333;
    border-bottom: 1px solid #eee;
    
    .message-link {
      color: #0066cc;
      text-decoration: underline;
      cursor: pointer;
      
      &:hover {
        color: #004c99;
      }
    }
    
    .mention-tag {
      color: #19beaa;
      font-weight: bold;
      background-color: rgba(25, 190, 170, 0.1);
      padding: 1px 3px;
      border-radius: 3px;
    }
  }
  
  .replies-section {
    flex: 1;
    overflow-y: auto;
    min-height: 100px;
    
    .replies-header {
      padding: 12px 20px;
      border-bottom: 1px solid #f0f0f0;
      
      .replies-title {
        font-size: 13px;
        font-weight: bold;
        color: #666;
      }
    }
    
    .replies-list {
      padding: 8px 20px;
      
      .no-replies {
        text-align: center;
        padding: 20px;
        color: #999;
        font-size: 13px;
      }
      
      .reply-item {
        display: flex;
        padding: 8px 0;
        
        &.self {
          flex-direction: row-reverse;
          
          .reply-content-wrapper {
            margin-left: 0;
            margin-right: 10px;
            text-align: right;
          }
          
          .reply-header {
            justify-content: flex-end;
          }
          
          .reply-text {
            background-color: #b2e281;
            
            &:before {
              right: inherit;
              left: 100%;
              border-right-color: transparent;
              border-left-color: #b2e281;
            }
          }
        }
        
        .reply-avatar {
          width: 28px;
          height: 28px;
          border-radius: 3px;
          cursor: pointer;
          transition: transform 0.2s;
          
          &:hover {
            transform: scale(1.1);
          }
        }
        
        .reply-content-wrapper {
          flex: 1;
          margin-left: 10px;
          min-width: 0;
        }
        
        .reply-header {
          display: flex;
          align-items: center;
          margin-bottom: 2px;
          
          .reply-author {
            font-size: 11px;
            color: #888;
          }
          
          .reply-time {
            font-size: 10px;
            color: #aaa;
            margin-left: 8px;
          }
        }
        
        .reply-text {
          display: inline-block;
          position: relative;
          padding: 6px 10px;
          max-width: ~'calc(100% - 20px)';
          min-height: 24px;
          line-height: 1.8;
          font-size: 12px;
          text-align: left;
          word-break: break-all;
          background-color: #fafafa;
          border-radius: 4px;
          
          &:before {
            content: " ";
            position: absolute;
            top: 6px;
            right: 100%;
            border: 5px solid transparent;
            border-right-color: #fafafa;
          }
          
          .message-link {
            color: #0066cc;
            text-decoration: underline;
            cursor: pointer;
            
            &:hover {
              color: #004c99;
            }
          }
          
          .mention-tag {
            color: #19beaa;
            font-weight: bold;
            background-color: rgba(25, 190, 170, 0.1);
            padding: 1px 3px;
            border-radius: 3px;
          }
        }
      }
    }
  }
  
  .reply-editor-container {
    border-top: 1px solid #eee;
    background-color: #fafafa;
    
    .reply-toolbar {
      display: flex;
      align-items: center;
      padding: 6px 12px;
      border-bottom: 1px solid #eee;
      
      .toolbar-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 24px;
        margin-right: 4px;
        border: 1px solid #d0d0d0;
        border-radius: 3px;
        background-color: #fff;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.15s;
        
        &:hover:not(:disabled) {
          background-color: #e9ecef;
          border-color: #b0b0b0;
        }
        
        &.active {
          background-color: #19beaa;
          color: #fff;
          border-color: #19beaa;
        }
        
        strong, em {
          font-size: 13px;
          font-weight: bold;
        }
      }
      
      .color-picker-wrapper {
        position: relative;
        
        .color-btn {
          width: auto;
          padding: 0 4px;
          
          .color-box {
            width: 14px;
            height: 14px;
            border-radius: 2px;
            border: 1px solid #ccc;
          }
          
          .color-arrow {
            font-size: 8px;
            margin-left: 2px;
            color: #666;
          }
        }
        
        .color-picker {
          position: absolute;
          top: 100%;
          left: 0;
          margin-top: 4px;
          padding: 6px;
          background: #fff;
          border: 1px solid #ddd;
          border-radius: 4px;
          box-shadow: 0 3px 10px rgba(0,0,0,0.2);
          z-index: 9999;
          display: flex;
          flex-wrap: wrap;
          width: 140px;
          
          .color-option {
            width: 20px;
            height: 20px;
            margin: 2px;
            border-radius: 3px;
            cursor: pointer;
            border: 1px solid #ddd;
            transition: transform 0.1s;
            
            &:hover {
              transform: scale(1.15);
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
          width: 180px;
          max-height: 250px;
          display: flex;
          flex-direction: column;
          
          .user-selector-header {
            padding: 6px;
            border-bottom: 1px solid #eee;
            
            .user-search-input {
              width: 100%;
              padding: 4px 6px;
              border: 1px solid #ddd;
              border-radius: 3px;
              font-size: 11px;
              outline: none;
              
              &:focus {
                border-color: #19beaa;
              }
            }
          }
          
          .user-list-dropdown {
            max-height: 150px;
            overflow-y: auto;
            
            .user-dropdown-item {
              display: flex;
              align-items: center;
              padding: 6px 10px;
              cursor: pointer;
              transition: background-color 0.15s;
              
              &:hover {
                background-color: #f5f5f5;
              }
              
              .user-dropdown-avatar {
                width: 20px;
                height: 20px;
                border-radius: 3px;
                margin-right: 6px;
              }
              
              .user-dropdown-name {
                font-size: 11px;
                color: #333;
              }
            }
            
            .user-dropdown-empty {
              padding: 12px;
              text-align: center;
              font-size: 11px;
              color: #999;
            }
          }
        }
      }
      
      .toolbar-spacer {
        flex: 1;
      }
      
      .send-reply-btn {
        padding: 4px 16px;
        font-size: 12px;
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
      }
    }
    
    .reply-editor {
      padding: 10px 12px;
      min-height: 60px;
      max-height: 120px;
      overflow-y: auto;
      border: none;
      outline: none;
      font-family: "Microsoft Yahei", Arial, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: #333;
      background-color: #fff;
      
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