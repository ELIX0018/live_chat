<script>
  import {mapGetters, mapMutations, mapActions} from 'vuex'

  export default {
    data() {
      return {
        editUser: {
          name: '',
          birthday: '',
          motto: '',
          img: ''
        },
        showAvatarPicker: false
      }
    },
    computed: {
      ...mapGetters(['showUserProfile', 'profileUser', 'isEditingProfile', 'me'])
    },
    watch: {
      profileUser(val) {
        if (val) {
          this.editUser = {
            name: val.name || val.loginName || '',
            birthday: val.birthday || '',
            motto: val.motto || '',
            img: val.img || ''
          }
        }
      }
    },
    methods: {
      ...mapMutations(['hideProfile']),
      ...mapActions(['updateUserInfo']),
      closeProfile() {
        this.hideProfile()
      },
      saveProfile() {
        const userInfo = {
          loginName: this.me.loginName
        }
        if (this.editUser.name) {
          userInfo.name = this.editUser.name
        }
        if (this.editUser.birthday) {
          userInfo.birthday = this.editUser.birthday
        }
        if (this.editUser.motto) {
          userInfo.motto = this.editUser.motto
        }
        if (this.editUser.img) {
          userInfo.img = this.editUser.img
        }
        this.$store.commit('updateMe', userInfo)
        this.updateUserInfo(userInfo)
        this.closeProfile()
      },
      onAvatarClick() {
        if (this.isEditingProfile) {
          this.showAvatarPicker = true
        }
      },
      selectAvatar(imgPath) {
        this.editUser.img = imgPath
        this.showAvatarPicker = false
      },
      formatDate(dateStr) {
        if (!dateStr) return '未设置'
        const date = new Date(dateStr)
        return date.toLocaleDateString('zh-CN')
      }
    }
  }
</script>

<template>
  <div class="profile-overlay" v-if="showUserProfile" @click.self="closeProfile">
    <div class="profile-modal">
      <div class="profile-header">
        <h3>{{ isEditingProfile ? '编辑个人信息' : '用户信息' }}</h3>
        <button class="close-btn" @click="closeProfile">×</button>
      </div>
      
      <div class="profile-content">
        <div class="avatar-section">
          <img 
            class="avatar" 
            :src="isEditingProfile ? editUser.img : (profileUser.img || '/static/images/2.png')"
            :alt="profileUser.loginName"
            @click="onAvatarClick"
            :class="{ clickable: isEditingProfile }"
          />
          <div class="avatar-picker" v-if="showAvatarPicker && isEditingProfile">
            <p>选择头像:</p>
            <div class="avatar-options">
              <img 
                v-for="img in ['/static/images/1.jpg', '/static/images/2.png', '/static/images/3.jpg']" 
                :key="img"
                :src="img" 
                class="avatar-option"
                @click="selectAvatar(img)"
              />
            </div>
          </div>
        </div>

        <div class="info-section" v-if="isEditingProfile">
          <div class="form-group">
            <label>用户名:</label>
            <input type="text" v-model="editUser.name" placeholder="请输入用户名" />
          </div>
          <div class="form-group">
            <label>登录账号:</label>
            <input type="text" :value="me.loginName" disabled class="disabled-input" />
          </div>
          <div class="form-group">
            <label>出生日期:</label>
            <input type="date" v-model="editUser.birthday" />
          </div>
          <div class="form-group">
            <label>座右铭:</label>
            <textarea v-model="editUser.motto" placeholder="写下你的座右铭..." rows="3"></textarea>
          </div>
        </div>

        <div class="info-section" v-else>
          <div class="info-item">
            <span class="label">用户名:</span>
            <span class="value">{{ profileUser.name || profileUser.loginName }}</span>
          </div>
          <div class="info-item">
            <span class="label">登录账号:</span>
            <span class="value">{{ profileUser.loginName }}</span>
          </div>
          <div class="info-item">
            <span class="label">出生日期:</span>
            <span class="value">{{ profileUser.birthday ? formatDate(profileUser.birthday) : '未设置' }}</span>
          </div>
          <div class="info-item">
            <span class="label">座右铭:</span>
            <span class="value">{{ profileUser.motto || '这个人很神秘，什么都没有留下...' }}</span>
          </div>
          <div class="info-item">
            <span class="label">注册时间:</span>
            <span class="value">{{ profileUser.createTime ? formatDate(profileUser.createTime) : '未知' }}</span>
          </div>
        </div>
      </div>

      <div class="profile-footer" v-if="isEditingProfile">
        <button class="btn-cancel" @click="closeProfile">取消</button>
        <button class="btn-save" @click="saveProfile">保存</button>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
  .profile-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .profile-modal {
    background-color: #fff;
    border-radius: 8px;
    width: 400px;
    max-width: 90%;
    max-height: 90vh;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    display: flex;
    flex-direction: column;
  }

  .profile-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px 20px;
    border-bottom: 1px solid #e0e0e0;

    h3 {
      margin: 0;
      font-size: 18px;
      color: #333;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #999;
      padding: 0;
      line-height: 1;

      &:hover {
        color: #333;
      }
    }
  }

  .profile-content {
    padding: 20px;
    overflow-y: auto;
    flex: 1;
  }

  .avatar-section {
    text-align: center;
    margin-bottom: 20px;

    .avatar {
      width: 100px;
      height: 100px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #e0e0e0;
      transition: all 0.3s;

      &.clickable {
        cursor: pointer;

        &:hover {
          border-color: #b2e281;
          transform: scale(1.05);
        }
      }
    }

    .avatar-picker {
      margin-top: 15px;
      padding: 15px;
      background-color: #f5f5f5;
      border-radius: 6px;

      p {
        margin: 0 0 10px 0;
        font-size: 14px;
        color: #666;
      }

      .avatar-options {
        display: flex;
        justify-content: center;
        gap: 10px;

        .avatar-option {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          cursor: pointer;
          border: 2px solid transparent;
          transition: all 0.2s;

          &:hover {
            border-color: #b2e281;
            transform: scale(1.1);
          }
        }
      }
    }
  }

  .info-section {
    .form-group {
      margin-bottom: 15px;

      label {
        display: block;
        margin-bottom: 5px;
        font-size: 14px;
        color: #666;
      }

      input[type="text"],
      input[type="date"],
      textarea {
        width: 100%;
        padding: 10px;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
        font-size: 14px;
        box-sizing: border-box;
        transition: border-color 0.2s;

        &:focus {
          outline: none;
          border-color: #b2e281;
        }
      }

      textarea {
        resize: vertical;
      }

      .disabled-input {
        background-color: #f5f5f5;
        color: #999;
        cursor: not-allowed;
      }
    }

    .info-item {
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;

      &:last-child {
        border-bottom: none;
      }

      .label {
        display: inline-block;
        width: 80px;
        color: #999;
        font-size: 14px;
      }

      .value {
        color: #333;
        font-size: 14px;
      }
    }
  }

  .profile-footer {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    padding: 15px 20px;
    border-top: 1px solid #e0e0e0;

    button {
      padding: 8px 20px;
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-cancel {
      background-color: #f5f5f5;
      border: 1px solid #e0e0e0;
      color: #666;

      &:hover {
        background-color: #e0e0e0;
      }
    }

    .btn-save {
      background-color: #b2e281;
      border: none;
      color: #fff;

      &:hover {
        background-color: #95c962;
      }
    }
  }
</style>
