<script>
  import {mapGetters} from 'vuex'
  import {mapMutations} from 'vuex'
  export default{
    computed: {
      ...mapGetters(['onlineUsers', 'communitySession', 'unreadCommunityCount', 'currentSession'])
    },
    methods: {
      ...mapMutations(['setCurrentSession', 'showProfile', 'resetUnreadCommunity']),
      onUserClick(item) {
        if (item.isCommunity) {
          this.setCurrentSession(item)
          this.resetUnreadCommunity()
        } else {
          this.setCurrentSession(item)
        }
      },
      onAvatarClick(e, item) {
        e.stopPropagation()
        if (item.isCommunity) {
          return
        }
        this.showProfile({
          user: item,
          isEditing: false
        })
      },
      displayName(user) {
        return user.name || user.loginName
      },
      isCommunityActive() {
        return this.currentSession && this.currentSession.isCommunity
      }
    },
    filters: {
      truncateStr(value){
        if (value.length > 7) {
          return value.substring(0, 6) + '...'
        }
        return value
      }
    }
  }
</script>
<template>
  <div class="user-list-panel">
    <div class="panel-header">
      <span>社群与在线用户</span>
      <span class="user-count">{{ onlineUsers.length }}人在线</span>
    </div>
    <ul class="user-list">
      <li class="community-item" 
          :class="{ active: isCommunityActive() }"
          @click="onUserClick(communitySession)">
        <img class="avatar community-avatar" :src="communitySession.img"/>
        <span class="user-name">{{displayName(communitySession) | truncateStr}}</span>
        <span class="unread-badge" v-if="unreadCommunityCount">{{unreadCommunityCount}}</span>
      </li>
      <li v-for="item in onlineUsers" :key="item.loginName" 
          :class="{ active: currentSession && currentSession.loginName === item.loginName }"
          @click="onUserClick(item)">
        <img class="avatar" :src="item.img" @click="onAvatarClick($event, item)"/>
        <span class="user-name">{{displayName(item) | truncateStr}}</span>
        <span class="unread-badge" v-if="item.notReadMsgCount">{{item.notReadMsgCount}}</span>
      </li>
    </ul>
  </div>
</template>
<style lang="less" scoped>
  .user-list-panel {
    border-bottom: solid 1px #24272C;
    padding: 10px 12px;

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 5px 0;
      margin-bottom: 8px;
      font-size: 13px;
      color: #999;

      .user-count {
        font-size: 12px;
        background-color: #3a3a3a;
        padding: 2px 8px;
        border-radius: 10px;
        color: #ddd;
      }
    }

    .user-list {
      max-height: 250px;
      overflow-y: auto;

      li {
        display: flex;
        align-items: center;
        padding: 8px 10px;
        margin-bottom: 2px;
        border-radius: 4px;
        cursor: pointer;
        transition: background-color 0.15s;

        &:hover {
          background-color: rgba(255, 255, 255, 0.05);
        }
        
        &.active {
          background-color: rgba(25, 190, 170, 0.3);
        }

        .avatar {
          width: 28px;
          height: 28px;
          border-radius: 3px;
          vertical-align: middle;
          cursor: pointer;
          transition: transform 0.2s;

          &:hover {
            transform: scale(1.15);
          }
          
          &.community-avatar {
            cursor: default;
            
            &:hover {
              transform: none;
            }
          }
        }

        .user-name {
          flex: 1;
          margin-left: 10px;
          font-size: 13px;
          color: #e0e0e0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .unread-badge {
          min-width: 18px;
          height: 18px;
          line-height: 18px;
          padding: 0 5px;
          font-size: 11px;
          text-align: center;
          background-color: #ff5050;
          color: #fff;
          border-radius: 9px;
          margin-left: 5px;
        }
      }
      
      .community-item {
        border-bottom: solid 1px #3a3a3a;
        padding-bottom: 10px;
        margin-bottom: 8px;
        
        .user-name {
          color: #19beaa;
          font-weight: bold;
        }
      }
    }
  }
</style>
