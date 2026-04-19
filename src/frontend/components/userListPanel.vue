<script>
  import {mapGetters} from 'vuex'
  import {mapMutations} from 'vuex'
  export default{
    computed: {
      ...mapGetters(['onlineUsers'])
    },
    methods: {
      ...mapMutations(['setCurrentSession', 'showProfile']),
      onUserClick(item) {
        this.setCurrentSession(item)
      },
      onAvatarClick(e, item) {
        e.stopPropagation()
        this.showProfile({
          user: item,
          isEditing: false
        })
      },
      displayName(user) {
        return user.name || user.loginName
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
      <span>当前在线用户</span>
      <span class="user-count">{{ onlineUsers.length }}人</span>
    </div>
    <ul class="user-list">
      <li v-for="item in onlineUsers" :key="item.loginName" @click="onUserClick(item)">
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
      max-height: 200px;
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
    }
  }
</style>
