/**
 * Vuex
 * http://vuex.vuejs.org/zh-cn/intro.html
 */
import Vue from 'vue';
import Vuex from 'vuex';
import animate from './animate';
import {
  ChatClient
} from './client'
import {
  findSession,
  findUser,
  copyProperties,
  guid
} from './util'
Vue.use(Vuex);

function connect(state) {
  state.client = new ChatClient({host: '127.0.0.1', port: 3000})
  if (!state.client.connect()) {
    alert('连接失败')
  }
}

const store = new Vuex.Store({
  state: {
    client: null,//socket 客户端
    users: [],//用户列表
    me: null, // 我的id（登录人id）
    sessions: [],// 会话列表
    currentSession: null,//当前聊天窗口id
    filterKey: '', //搜索用户的所搜词
    barrageContainer: null,
    showUserProfile: false,
    profileUser: null,
    isEditingProfile: false,
    
    communityMessages: [],
    topics: [],
    currentTopic: null,
    showTopicDetail: false,
    communitySession: {
      loginName: '__community__',
      name: '社群',
      img: '/static/images/2.png',
      messages: [],
      isCommunity: true
    },
    unreadCommunityCount: 0,
    unreadTopicsCount: 0,
    mentionedMessages: [],
    showMentionNotification: false,
    currentMention: null
  },
  getters: {
    client: ({client}) => client,
    users: ({users}) => users,
    onlineUsers: ({users, myLoginName}) => users.filter(user => user.loginName !== myLoginName),
    me: ({me}) => me,
    myLoginName: ({myLoginName}) => myLoginName,
    sessions: ({sessions, filterKey}) => sessions && sessions.filter(session => !filterKey || session.loginName.toUpperCase().includes(filterKey.toUpperCase())),
    currentSession: ({currentSession}) => currentSession,
    showUserProfile: ({showUserProfile}) => showUserProfile,
    profileUser: ({profileUser}) => profileUser,
    isEditingProfile: ({isEditingProfile}) => isEditingProfile,
    
    communityMessages: ({communityMessages}) => communityMessages,
    topics: ({topics}) => topics,
    currentTopic: ({currentTopic}) => currentTopic,
    showTopicDetail: ({showTopicDetail}) => showTopicDetail,
    communitySession: ({communitySession}) => communitySession,
    unreadCommunityCount: ({unreadCommunityCount}) => unreadCommunityCount,
    unreadTopicsCount: ({unreadTopicsCount}) => unreadTopicsCount,
    mentionedMessages: ({mentionedMessages}) => mentionedMessages,
    showMentionNotification: ({showMentionNotification}) => showMentionNotification,
    currentMention: ({currentMention}) => currentMention,
    
    isCurrentSessionCommunity: ({currentSession}) => currentSession && currentSession.isCommunity,
    allUsersWithCommunity: ({users, communitySession, me}) => {
      let result = [communitySession]
      if (me) {
        result = result.concat(users.filter(u => u.loginName !== me.loginName))
      } else {
        result = result.concat(users)
      }
      return result
    }
  },
  mutations: {
    //初始化会话记录
    initSessions(state, sessions){
      let userMapNotRead = {},
        users = state.users
      //计算有多少条未读，和登录用户匹配
      sessions.forEach(session => {
        session.messages.forEach(msg => {
          if (!msg.read) {
            if (!userMapNotRead[session.loginName]) {
              userMapNotRead[session.loginName] = 0
            }
            userMapNotRead[session.loginName]++
          }
        })
      })

      users.forEach(user => {
        let count = userMapNotRead[user.loginName]//未读数量
        let index = users.indexOf(user)//在线用户的下标
        user.notReadMsgCount = count
        users.splice(index, 1, user)
      })

      state.sessions = sessions
    },
    //设置当前会话
    setCurrentSession (state, session) {
      if (session.isCommunity) {
        state.currentSession = state.communitySession
        return
      }
      
      if (!session.messages) session.messages = []
      let exitSession = findSession(session.loginName)
      if (exitSession) {
        state.currentSession = exitSession
      } else {
        exitSession = session
        state.currentSession = session //sessions包含currentSession的引用
        state.sessions.push(session)
      }

      exitSession.notRead = 0

      for(var j = 0; j < exitSession.messages.length;j++){
        if(!exitSession.messages[j].read && state.me.loginName === exitSession.messages[j].to){
          //当前窗口中有发送给自己的消息，就算阅读了
          state.client.read(exitSession.messages[j])
          break
        }
      }

      let find = findUser(session.loginName);
      if (find) {
        let index = state.users.indexOf(find)
        find.notReadMsgCount = 0
        state.users.splice(index, 1, find)
      }
    },
    //初始化用户列表
    initUsers(state, user){
      state.me = user
      state.users = user.onlineUsers
    },
    //更新用户列表中用户的信息
    refreshUser(state, user){
      let oldUser
      if ((oldUser = findUser(user.loginName))) {
        const index = state.users.indexOf(oldUser)
        for (let key in user) {
          if (user.hasOwnProperty(key)) {
            Vue.set(oldUser, key, user[key])
          }
        }
        state.users.splice(index, 1, oldUser)
        
        // 更新 currentSession 中的用户信息（如果当前正在和该用户聊天）
        if (state.currentSession && state.currentSession.loginName === user.loginName) {
          for (let key in user) {
            if (user.hasOwnProperty(key)) {
              Vue.set(state.currentSession, key, user[key])
            }
          }
        }
        
        // 更新 sessions 列表中的用户信息
        if (state.sessions) {
          const session = state.sessions.find(s => s.loginName === user.loginName)
          if (session) {
            for (let key in user) {
              if (user.hasOwnProperty(key)) {
                Vue.set(session, key, user[key])
              }
            }
          }
        }
        return
      }
      //将用户加入列表
      state.users.push(user)
    },
    setFilterKey: (state, value) => state.filterKey = value,
    logout: (state) => state.me = null,
    updateMe(state, user) {
      if (!state.me) return
      for (let key in user) {
        if (user.hasOwnProperty(key) && key !== 'loginName') {
          Vue.set(state.me, key, user[key])
        }
      }
    },
    showProfile(state, {user, isEditing}) {
      state.profileUser = user
      state.isEditingProfile = isEditing
      state.showUserProfile = true
    },
    hideProfile(state) {
      state.showUserProfile = false
      state.profileUser = null
      state.isEditingProfile = false
    },
    appendBarrage: (state, message) => {
      let speed = 3,
        className,
        barrage = document.createElement("div"),
        max = 1,//
        min = 0

      barrage.classList.add("barrage");

      barrage.innerHTML = message.content
      className = message.from === state.me.loginName
        ? 'myBarrage'
        : 'otherBarrage'
      barrage.classList.add(className);
      barrage.style.left = (state.barrageContainer.offsetWidth) + "px";
      state.barrageContainer.appendChild(barrage);
      barrage.style.top = (Math.random() * (max - min) + min) * (state.barrageContainer.offsetHeight - barrage.offsetHeight) + "px";
      animate(barrage, "left", state.barrageContainer.offsetWidth + barrage.offsetWidth, speed, function () {
        barrage.parentNode.removeChild(barrage);
      })
    },
    
    setCommunityMessages(state, messages) {
      state.communityMessages = messages
      state.communitySession.messages = messages
    },
    
    appendCommunityMessage(state, message) {
      state.communityMessages.push(message)
      state.communitySession.messages.push(message)
      
      if (!state.currentSession || !state.currentSession.isCommunity) {
        state.unreadCommunityCount++
      }
    },
    
    setTopics(state, topics) {
      state.topics = topics
      if (topics && topics.length > 0) {
        topics.forEach(topic => {
          topic.self = (topic.from === state.me.loginName)
        })
      }
    },
    
    appendTopic(state, topic) {
      state.topics.unshift(topic)
      state.communitySession.messages.push(topic)
      
      if (!state.currentSession || !state.currentSession.isCommunity) {
        state.unreadTopicsCount++
      }
    },
    
    setCurrentTopic(state, topic) {
      state.currentTopic = topic
    },
    
    showTopicDetail(state, topicId) {
      state.showTopicDetail = true
      if (topicId) {
        const topic = state.topics.find(t => t.id === topicId)
        if (topic) {
          state.currentTopic = topic
        }
      }
    },
    
    hideTopicDetail(state) {
      state.showTopicDetail = false
      state.currentTopic = null
    },
    
    appendTopicReply(state, { topicId, reply }) {
      const topic = state.topics.find(t => t.id === topicId)
      if (topic) {
        if (!topic.replies) topic.replies = []
        topic.replies.push(reply)
      }
    },
    
    resetUnreadCommunity(state) {
      state.unreadCommunityCount = 0
    },
    
    resetUnreadTopics(state) {
      state.unreadTopicsCount = 0
    },
    
    appendMentionedMessage(state, message) {
      state.mentionedMessages.push(message)
      state.showMentionNotification = true
      state.currentMention = message
    },
    
    hideMentionNotification(state) {
      state.showMentionNotification = false
    },
    
    clearMentionedMessages(state) {
      state.mentionedMessages = []
    }
  },
  actions: {
    register({state}, payload){
      connect(state)
      state.client.register(payload)
    },
    login({state}, payload) {
      connect(state)
      state.client.login(payload)
    },
    sendMsg ({state}, content) {
      let msgId = guid(),
        message = {
          id: msgId,
          from: state.me.loginName,
          to: state.currentSession.loginName,
          content,
          self: true,
          read: false,
          date: new Date()
        }

      let session = {}
      copyProperties(session, state.currentSession)
      session.messages.push(message)
      state.currentSession = session
      //往当前窗口写消息

      state.client.sendMsg({
        id: msgId,
        'from': state.me.loginName,
        'to': state.currentSession.loginName,
        content
      })
    },
    sendBarrage({state}, content){
      state.client.sendBarrage({
        'from': state.me.loginName,
        content
      })
    },
    updateUserInfo({state}, userInfo) {
      state.client.updateUserInfo(userInfo)
    },
    
    sendCommunityMsg({state}, content) {
      let msgId = guid(),
        message = {
          id: msgId,
          from: state.me.loginName,
          fromName: state.me.name || state.me.loginName,
          fromImg: state.me.img,
          content,
          self: true,
          date: new Date(),
          type: 'community'
        }

      state.communityMessages.push(message)
      state.communitySession.messages.push(message)
      
      let session = {}
      copyProperties(session, state.communitySession)
      session.messages = state.communitySession.messages
      state.currentSession = session

      state.client.sendCommunityMsg({
        id: msgId,
        'from': state.me.loginName,
        content
      })
    },
    
    sendTopic({state}, { title, content }) {
      state.client.sendTopic({
        'from': state.me.loginName,
        title,
        content
      })
    },
    
    sendTopicReply({state}, { topicId, content }) {
      let msgId = guid()
      
      let reply = {
        id: msgId,
        from: state.me.loginName,
        fromName: state.me.name || state.me.loginName,
        fromImg: state.me.img,
        content,
        self: true,
        date: new Date()
      }
      
      if (state.currentTopic && state.currentTopic.id === topicId) {
        if (!state.currentTopic.replies) state.currentTopic.replies = []
        state.currentTopic.replies.push(reply)
      }
      
      state.client.sendTopicReply({
        id: msgId,
        'from': state.me.loginName,
        topicId,
        content
      })
    },
    
    getCommunityMessages({state}) {
      state.client.getCommunityMessages()
    },
    
    getTopics({state}) {
      state.client.getTopics()
    },
    
    getTopicDetail({state}, topicId) {
      state.client.getTopicDetail(topicId)
    }
  }
});
export default store
