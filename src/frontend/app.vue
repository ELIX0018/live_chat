<script>
  import Card from './components/card';
  import TextBox from './components/textBox';
  import Message from './components/message';
  import loginPanel from './components/loginPanel.vue';
  import userListPanel from './components/userListPanel.vue';
  import danmu from './components/danmu.vue';
  import userProfile from './components/userProfile.vue';
  import topicDetail from './components/topicDetail.vue';
  import store from './js/store'
  import {
    mapGetters,
    mapMutations,
    mapActions
  } from 'vuex'
  export default {
    components: {Card, TextBox, Message, loginPanel, userListPanel, danmu, userProfile, topicDetail},
    computed: {
      ...mapGetters(['me', 'showMentionNotification', 'currentMention'])
    },
    methods: {
      ...mapMutations(['hideMentionNotification']),
      ...mapActions(['getCommunityMessages', 'getTopics']),
      onMentionClick() {
        this.hideMentionNotification()
      }
    },
    mounted() {
      if (this.me) {
        this.getCommunityMessages()
        this.getTopics()
      }
    },
    watch: {
      me(newVal) {
        if (newVal) {
          this.getCommunityMessages()
          this.getTopics()
        }
      }
    }
  }
</script>

<template>
  <div class="view" v-if="me">
    <div class="sidebar">
      <card></card>
      <userListPanel></userListPanel>
    </div>
    <div class="main">
      <message></message>
      <TextBox></TextBox>
    </div>
    <danmu></danmu>
    <userProfile></userProfile>
    <topicDetail></topicDetail>
    
    <div v-if="showMentionNotification && currentMention" class="mention-notification" @click="onMentionClick">
      <div class="mention-icon">@</div>
      <div class="mention-content">
        <div class="mention-title">有人@了你</div>
        <div class="mention-sender">{{ currentMention.fromName || currentMention.from }}</div>
        <div class="mention-preview">{{ currentMention.content }}</div>
      </div>
      <button class="mention-close" @click.stop="hideMentionNotification">×</button>
    </div>
  </div>
  <div class="view" v-else>
    <loginPanel></loginPanel>
  </div>
</template>

<style lang="less" scoped>
  .view {
    margin: 0 auto;
    height: 100%;

    overflow: hidden;
    position: relative;
    border-radius: 3px;

    .sidebar, .main {
      height: 100%;
    }
    .sidebar {
      float: left;
      width: 25%;
      color: #f4f4f4;
      background-color: #2e3238;
      overflow: scroll;
    }
    .main {
      width: 75%;
      position: relative;
      overflow: hidden;
      background-color: #eee;
    }
    .text {
      position: absolute;
      width: 100%;
      bottom: 0;
      left: 0;
    }
    .message {
      height: ~'calc(100% - 160px)';
    }
    
    .mention-notification {
      position: fixed;
      top: 20px;
      right: 20px;
      background-color: #fff;
      border-radius: 8px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
      padding: 12px 16px;
      display: flex;
      align-items: flex-start;
      max-width: 300px;
      z-index: 2000;
      cursor: pointer;
      border-left: 4px solid #19beaa;
      animation: slideIn 0.3s ease-out;
      
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      .mention-icon {
        width: 36px;
        height: 36px;
        background-color: #19beaa;
        border-radius: 50%;
        display: flex;
        justify-content: center;
        align-items: center;
        color: #fff;
        font-size: 18px;
        font-weight: bold;
        margin-right: 12px;
        flex-shrink: 0;
      }
      
      .mention-content {
        flex: 1;
        min-width: 0;
        
        .mention-title {
          font-size: 13px;
          font-weight: bold;
          color: #333;
          margin-bottom: 2px;
        }
        
        .mention-sender {
          font-size: 11px;
          color: #19beaa;
          margin-bottom: 4px;
        }
        
        .mention-preview {
          font-size: 12px;
          color: #666;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 200px;
        }
      }
      
      .mention-close {
        width: 20px;
        height: 20px;
        border: none;
        background-color: transparent;
        color: #999;
        font-size: 16px;
        cursor: pointer;
        display: flex;
        justify-content: center;
        align-items: center;
        margin-left: 8px;
        flex-shrink: 0;
        
        &:hover {
          color: #666;
        }
      }
    }
  }

  @media screen and (min-width: 1200px) {
    .view {
      width: 900px;
      height: 100%;
    }

    .loginPanel {
      width: 900px;
      height: 100%;
      margin: 0 auto;
    }
  }

</style>
