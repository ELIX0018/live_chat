<script>
  import {mapGetters, mapMutations, mapActions} from 'vuex'
  export default {
    computed: {
      ...mapGetters(['me', 'currentSession', 'users', 'isCurrentSessionCommunity', 'topics'])
    },
    filters: {
      time (date) {
        if (typeof date === 'string') {
          date = new Date(date);
        }
        return date.getHours() + ':' + date.getMinutes();
      },
      readFilter(alreadyRead){
        return alreadyRead
          ? '已读'
          : '未读'
      }
    },
    directives: {
      'scroll-bottom': {
        componentUpdated(el){
          el.scrollTop = el.scrollHeight - el.clientHeight;
        }
      }
    },
    methods: {
      ...mapMutations(['showProfile']),
      ...mapActions(['getTopics']),
      handleImageError(e) {
        e.target.style.display = 'none';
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
      findUserByLoginName(loginName) {
        return this.users.find(u => u.loginName === loginName)
      },
      onClickAvatar(isSelf, item) {
        if (isSelf) {
          this.showProfile({
            user: this.me,
            isEditing: true
          })
        } else if (item && item.from) {
          const otherUser = this.findUserByLoginName(item.from)
          if (otherUser) {
            this.showProfile({
              user: otherUser,
              isEditing: false
            })
          }
        } else {
          const otherUser = this.findUserByLoginName(this.currentSession.loginName)
          this.showProfile({
            user: otherUser || this.currentSession,
            isEditing: false
          })
        }
      },
      getMessageAvatar(item) {
        if (this.isCurrentSessionCommunity) {
          return item.self ? this.me.img : (item.fromImg || '/static/images/2.png')
        }
        return item.self ? this.me.img : this.currentSession.img
      },
      getMessageSenderName(item) {
        if (this.isCurrentSessionCommunity && !item.self) {
          return item.fromName || item.from
        }
        return ''
      },
      isTopicMessage(item) {
        return item.type === 'topic'
      },
      onClickTopic(topicId) {
        this.$store.commit('showTopicDetail', topicId)
      }
    },
    mounted() {
      this.getTopics()
    }
  }
</script>

<template>
  <div class="message" v-scroll-bottom>
    <ul v-if="currentSession">
      <li v-for="item in currentSession.messages" :key="item.id">
        <p class="time">
          <span>{{ item.date | time}}</span>
        </p>
        
        <div v-if="isTopicMessage(item)" class="topic-card" @click="onClickTopic(item.id)">
          <div class="topic-header">
            <img 
              class="avatar" 
              width="24" 
              height="24" 
              :src="item.self ? me.img : item.fromImg"
            />
            <span class="topic-sender">{{ item.fromName || item.from }}</span>
            <span class="topic-badge">主题</span>
          </div>
          <div class="topic-title">{{ item.title }}</div>
          <div class="topic-content" v-html="formatContent(item.content)"></div>
          <div class="topic-footer">
            <span class="reply-count">{{ item.replies ? item.replies.length : 0 }} 条回复</span>
          </div>
        </div>
        
        <div v-else class="main" :class="{ self: item.self, 'community-message': isCurrentSessionCommunity }">
          <img 
            class="avatar" 
            width="30" 
            height="30" 
            :src="getMessageAvatar(item)"
            @click="onClickAvatar(item.self, item)"
          />
          <div class="message-content-wrapper">
            <div v-if="isCurrentSessionCommunity && !item.self" class="sender-name">
              {{ getMessageSenderName(item) }}
            </div>
            <div class="text" v-html="formatContent(item.content)"></div>
          </div>
          <div v-if="item.self && !isCurrentSessionCommunity" class="read-text">{{ item.read | readFilter}} </div>
        </div>
      </li>
    </ul>
  </div>
</template>

<style lang="less" scoped>
  .message {
    padding: 10px 15px;
    overflow-y: scroll;

    li {
      margin-bottom: 15px;
    }
    .time {
      margin: 7px 0;
      text-align: center;

      > span {
        display: inline-block;
        padding: 0 18px;
        font-size: 12px;
        color: #fff;
        border-radius: 2px;
        background-color: #dcdcdc;
      }
    }
    .avatar {
      float: left;
      margin: 0 10px 0 0;
      border-radius: 3px;
      cursor: pointer;
      transition: transform 0.2s;

      &:hover {
        transform: scale(1.1);
      }
    }
    .text {
      vertical-align: middle;
      display: inline-block;
      position: relative;
      padding: 0 10px;
      max-width: ~'calc(100% - 40px)';
      min-height: 30px;
      line-height: 2.5;
      font-size: 12px;
      text-align: left;
      white-space: pre-wrap;
      word-break: normal;
      overflow-wrap: break-word;
      background-color: #fafafa;
      border-radius: 4px;

      &:before {
        content: " ";
        position: absolute;
        top: 9px;
        right: 100%;
        border: 6px solid transparent;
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

      img {
        width: 150px;
        height: 150px;
        max-width: 150px;
        max-height: 150px;
        border-radius: 4px;
        display: block;
        margin: 5px 0;
        object-fit: contain;
      }
      
      .mention-tag {
        color: #19beaa;
        font-weight: bold;
        background-color: rgba(25, 190, 170, 0.1);
        padding: 1px 3px;
        border-radius: 3px;
      }
    }

    .read-text {
      vertical-align: bottom;
      display: inline-block;
      position: relative;
      top:20px;
      left: -5px;
      padding: 0 10px;
      max-width: ~'calc(100% - 40px)';
      min-height: 30px;
      line-height: 2;
      font-size: 10px;
      text-align: left;
      word-break: break-all;
      border-radius: 4px;
    }

    .self {
      text-align: right;

      .avatar {
        float: right;
        margin: 0 0 0 10px;
      }
      .text {
        background-color: #b2e281;

        &:before {
          right: inherit;
          left: 100%;
          border-right-color: transparent;
          border-left-color: #b2e281;
        }
      }
    }
    
    .community-message {
      .message-content-wrapper {
        display: inline-block;
        text-align: left;
      }
      
      .sender-name {
        font-size: 11px;
        color: #888;
        margin-bottom: 2px;
        padding-left: 4px;
      }
    }
    
    .topic-card {
      background-color: #fff;
      border-radius: 8px;
      padding: 12px;
      cursor: pointer;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
      transition: all 0.2s;
      border: 1px solid #e0e0e0;
      
      &:hover {
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        border-color: #19beaa;
      }
      
      .topic-header {
        display: flex;
        align-items: center;
        margin-bottom: 8px;
        
        .avatar {
          width: 24px;
          height: 24px;
          margin: 0 8px 0 0;
          float: none;
          
          &:hover {
            transform: none;
          }
        }
        
        .topic-sender {
          font-size: 12px;
          color: #666;
          margin-right: 8px;
        }
        
        .topic-badge {
          font-size: 10px;
          padding: 2px 6px;
          background-color: #19beaa;
          color: #fff;
          border-radius: 3px;
        }
      }
      
      .topic-title {
        font-size: 14px;
        font-weight: bold;
        color: #333;
        margin-bottom: 6px;
      }
      
      .topic-content {
        font-size: 12px;
        color: #666;
        line-height: 1.6;
        max-height: 60px;
        overflow: hidden;
        text-overflow: ellipsis;
        
        .mention-tag {
          color: #19beaa;
          font-weight: bold;
          background-color: rgba(25, 190, 170, 0.1);
          padding: 1px 3px;
          border-radius: 3px;
        }
      }
      
      .topic-footer {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid #f0f0f0;
        
        .reply-count {
          font-size: 11px;
          color: #999;
        }
      }
    }
  }
</style>
