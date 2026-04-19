<script>
  import {mapGetters, mapMutations} from "vuex";
  export default {
    computed: {
      ...mapGetters([
        'me'
      ]),
      displayName() {
        return this.me.name || this.me.loginName
      }
    },
    methods: {
      ...mapMutations(['setFilterKey', 'showProfile']),
      onKeyup (e) {
        this.setFilterKey(e.target.value);
      },
      openProfile() {
        this.showProfile({
          user: this.me,
          isEditing: true
        })
      }
    }
  };
</script>

<template>
  <div class="card">
    <header class="profile-header" @click="openProfile">
      <img class="avatar" width="40" height="40" :alt="displayName" :src="me.img">
      <p class="name">{{displayName}}</p>
    </header>
    <footer>
      <input class="search" type="text" placeholder="search user..." @keyup="onKeyup">
    </footer>
  </div>
</template>

<style scoped lang="less">
  .card {
    padding: 12px;
    border-bottom: solid 1px #24272C;

    footer {
      margin-top: 10px;
    }

    .profile-header {
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.8;
      }
    }

    .avatar, .name {
      vertical-align: middle;
    }
    .avatar {
      border-radius: 2px;
      cursor: pointer;
    }
    .name {
      display: inline-block;
      margin: 0 0 0 15px;
      font-size: 16px;
      cursor: pointer;
    }
    .search {
      padding: 0 10px;
      width: 100%;
      font-size: 12px;
      color: #fff;
      height: 30px;
      line-height: 30px;
      border: solid 1px #3a3a3a;
      border-radius: 4px;
      outline: none;
      background-color: #26292E;
    }
  }
</style>
