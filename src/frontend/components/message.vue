<script>
  import {mapGetters, mapMutations} from 'vuex'
  export default {
    computed: {
      ...mapGetters(['me', 'currentSession', 'users'])
    },
    filters: {
      // 将日期过滤为 hour:minutes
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
      // 发送消息后滚动到底部
      'scroll-bottom': {
        componentUpdated(el){
          el.scrollTop = el.scrollHeight - el.clientHeight;
        }
      }
    },
    methods: {
      ...mapMutations(['showProfile']),
      handleImageError(e) {
        e.target.style.display = 'none';
      },
      formatContent(content) {
        if (!content) return content;
        
        let formattedContent = content;
        
        const linkPattern = /\$\{(https?:\/\/[^\s\}]+)\}/g;
        formattedContent = formattedContent.replace(linkPattern, '<a href="$1" target="_blank" class="message-link">$1</a>');
        
        return formattedContent;
      },
      findUserByLoginName(loginName) {
        return this.users.find(u => u.loginName === loginName)
      },
      onClickAvatar(isSelf) {
        if (isSelf) {
          this.showProfile({
            user: this.me,
            isEditing: true
          })
        } else {
          const otherUser = this.findUserByLoginName(this.currentSession.loginName)
          this.showProfile({
            user: otherUser || this.currentSession,
            isEditing: false
          })
        }
      }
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
        <div class="main" :class="{ self: item.self }">
          <img 
            class="avatar" 
            width="30" 
            height="30" 
            :src="item.self ? me.img : currentSession.img"
            @click="onClickAvatar(item.self)"
          />
          <div class="text" v-html="formatContent(item.content)"></div>
          <div v-if="item.self" class="read-text">{{ item.read | readFilter}} </div>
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
      word-break: break-all;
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
  }
</style>
