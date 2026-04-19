var express = require('express'),
  cookie = require('cookie-parser'),
  fs = require('fs'),
  path = require('path'),
  app = express(),
  http = require('http').Server(app),
  io = require('socket.io')(http),
  util = require('./util'),
  defaultPhoto = '/static/images/2.png',
  namePrefix = 'user$',
  appPath = __dirname.replace(/backend/, '')
appPath = appPath.replace(/src/, '')

var dataDir = path.join(appPath, 'data')
var usersFile = path.join(dataDir, 'users.json')

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }
}

function loadUsers() {
  ensureDataDir()
  if (fs.existsSync(usersFile)) {
    try {
      var content = fs.readFileSync(usersFile, 'utf-8')
      return JSON.parse(content)
    } catch (e) {
      console.error('Error loading users.json:', e.message)
      return {}
    }
  }
  return {}
}

function saveUsers(users) {
  ensureDataDir()
  try {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2), 'utf-8')
  } catch (e) {
    console.error('Error saving users.json:', e.message)
  }
}

var hashStore = loadUsers()
var setStore = {
  room: []
}

var communityMessages = []
var topics = []
var nextTopicId = 1

function getOnlineLoginNames() {
  var result = []
  for (var key in loginNameMapSocket) {
    if (key.startsWith(namePrefix)) {
      result.push(key.substring(namePrefix.length))
    }
  }
  return result
}

function extractMentions(content) {
  var mentionPattern = /@(\w+)/g
  var mentions = []
  var match
  while ((match = mentionPattern.exec(content)) !== null) {
    if (mentions.indexOf(match[1]) === -1) {
      mentions.push(match[1])
    }
  }
  return mentions
}

function notifyMentionedUsers(mentions, message) {
  var onlineUsers = getOnlineLoginNames()
  mentions.forEach(function(loginName) {
    if (onlineUsers.indexOf(loginName) !== -1) {
      var targetSocket = loginNameMapSocket[namePrefix + loginName]
      if (targetSocket) {
        targetSocket.emit('receiveMention', message)
      }
    }
  })
}

var redisClient = {
  hgetall: function (key, callback) {
    var data = hashStore[key] || null
    callback(null, data)
  },
  hmset: function (key) {
    var obj = hashStore[key] || {}
    if (arguments.length === 2 && typeof arguments[1] === 'object') {
      var sourceObj = arguments[1]
      for (var prop in sourceObj) {
        if (sourceObj.hasOwnProperty(prop)) {
          obj[prop] = sourceObj[prop]
        }
      }
    } else {
      for (var i = 1; i < arguments.length; i += 2) {
        if (i + 1 < arguments.length) {
          obj[arguments[i]] = arguments[i + 1]
        }
      }
    }
    hashStore[key] = obj
    saveUsers(hashStore)
  },
  smembers: function (key, callback) {
    var members = setStore[key] || []
    callback(null, members.slice())
  },
  sadd: function (key, member) {
    if (!setStore[key]) setStore[key] = []
    if (setStore[key].indexOf(member) === -1) {
      setStore[key].push(member)
    }
  },
  srem: function (key, member) {
    if (!setStore[key]) return
    var index = setStore[key].indexOf(member)
    if (index !== -1) {
      setStore[key].splice(index, 1)
    }
  }
}

//express配置
app.use(cookie())
app.use('/static', express.static(appPath + '/dist/static'))
app.get('/', function (req, res) {
  res.sendFile(appPath + '/dist/index.html');
});

//socket连接，注册事件
io.on('connection', onConnect)

var loginNameMapSocket = {}, //上线注册列表
  registerCode = 'xjbmy' //注册秘钥

function onConnect(socket) {
  socket.on('register', onRegister.bind(socket))
  socket.on('login', onLogin.bind(socket))
  socket.on('sendMsg', onSendMsg.bind(socket))
  socket.on('sendBarrage', onSendBarrage.bind(socket))
  socket.on('read', onRead.bind(socket))
  socket.on('updateUserInfo', onUpdateUserInfo.bind(socket))
  socket.on('disconnect', onDisconnected.bind(socket))
  
  socket.on('sendCommunityMsg', onSendCommunityMsg.bind(socket))
  socket.on('sendTopic', onSendTopic.bind(socket))
  socket.on('sendTopicReply', onSendTopicReply.bind(socket))
  socket.on('getCommunityMessages', onGetCommunityMessages.bind(socket))
  socket.on('getTopics', onGetTopics.bind(socket))
  socket.on('getTopicDetail', onGetTopicDetail.bind(socket))
}

//广播弹幕
function onSendBarrage(message) {
  io.emit('receiveBarrage',message)
}

function onRead(message) {
  redisClient.hgetall(message.to, (function (error, userInfo) {
    if (error || !userInfo) return
    userInfo.sessions = JSON.parse(userInfo.sessions)
    var session = userInfo.sessions.find(session => session.loginName === message.from)
    if (session && session.messages) {
      session.messages.forEach(msg => {
        if (!msg.read) {
          msg.read = true
          var targetSocket = loginNameMapSocket[namePrefix + message.to]
          if (targetSocket) {
            targetSocket.emit('receiveRead', msg)
          }
        }
      })
    }
    redisClient.hmset(message.to, 'sessions', JSON.stringify(userInfo.sessions))
  }).bind(this))
  redisClient.hgetall(message.from, (function (error, userInfo) {
    if (error || !userInfo) return
    userInfo.sessions = JSON.parse(userInfo.sessions)
    var session = userInfo.sessions.find(session => session.loginName === message.to)
    if (session && session.messages) {
      session.messages.forEach(msg => {
        if (!msg.read) {
          msg.read = true
          var targetSocket = loginNameMapSocket[namePrefix + message.from]
          if (targetSocket) {
            targetSocket.emit('receiveRead', msg)
          }
        }
      })
    }
    redisClient.hmset(message.from, 'sessions', JSON.stringify(userInfo.sessions))
  }).bind(this))
}

function onDisconnected() {
  var disconnected = false,
    disconnectName,
    disconnectedUser = null
  for (var key in loginNameMapSocket) {
    if (loginNameMapSocket[key].id === this.id) {
      delete loginNameMapSocket[key]
      disconnected = true
      disconnectName = key
      break
    }
  }
  redisClient.smembers('room', (function (error, loginUsers) {
    if (error) throw error
    for (var j = 0; j < loginUsers.length; j++) {
      var userStr = loginUsers[j]
      var userObj = JSON.parse(userStr)
      if (namePrefix + userObj.loginName === disconnectName) {
        redisClient.srem('room', userStr)
        disconnectedUser = userObj
      }
    }
    if (disconnectedUser) {
      io.emit('disconnect', disconnectedUser.loginName)
      console.log(disconnectedUser.loginName + " disconnected")
    }
  }).bind(this))
  if (!disconnected) {
    console.log("disconnect cant find socketId")
  }
}

function buildUserInfo(loginName) {
  if (hashStore[loginName]) {
    var user = {}
    user.loginName = hashStore[loginName].loginName
    user.img = hashStore[loginName].img || defaultPhoto
    user.name = hashStore[loginName].name || hashStore[loginName].loginName
    user.birthday = hashStore[loginName].birthday || ''
    user.motto = hashStore[loginName].motto || '这个人很神秘，什么都没有留下...'
    user.createTime = hashStore[loginName].createTime
    return user
  }
  return null
}

function onRegister(credential) {
  if (credential.registerCode !== registerCode) {
    return void this.emit('register', util.response.fail('验证秘钥失败'))
  }
  redisClient.hgetall(credential.loginName, (function (error, userInfo) {
    if (error) throw(error)
    if (userInfo) {
      return void this.emit('register', util.response.fail('用户名已被注册'))
    }

    //查询在线用户
    redisClient.smembers('room', (function (error, loginUsers) {
      if (error) throw error

      var user = {}
      util.copyProperties(user, credential)
      user.sessions = []
      user.img = credential.img
        ? credential.img
        : defaultPhoto
      user.createTime = new Date()

      user.sessions = JSON.stringify(user.sessions)
      redisClient.hmset(credential.loginName, user)//注册入库

      redisClient.sadd('room', JSON.stringify({
        loginName: user.loginName,
        img: user.img
      }))//加入聊天室
      user.onlineUsers = []
      user.sessions = []
      
      // 从 hashStore 构建完整的在线用户信息
      loginUsers.forEach(function(loginUserStr) {
        var loginUser = JSON.parse(loginUserStr)
        var fullUserInfo = buildUserInfo(loginUser.loginName)
        if (fullUserInfo) {
          user.onlineUsers.push(fullUserInfo)
        } else {
          user.onlineUsers.push(loginUser)
        }
      })
      
      var currentUserFullInfo = buildUserInfo(user.loginName)
      for (var key in loginNameMapSocket) {
        if (key === namePrefix + user.loginName) continue
        loginNameMapSocket[key].emit('notifyUserLogin', currentUserFullInfo || user)//广播，该用户上线了
      }
      
      this.emit('register', util.response.ok(user))//通知前段注册成功

      loginNameMapSocket[namePrefix + credential.loginName] = this//缓存socket
    }).bind(this))
  }).bind(this))
}

function onLogin(credential) {
  //获取用户信息,聊天记录
  redisClient.hgetall(credential.loginName, (function (err, userInfo) {
    if (err) throw(err)

    if (!userInfo) {
      return void this.emit('login', util.response.fail('用户名不存在，请注册'))
    }
    if (userInfo.password !== credential.password) {
      return void this.emit('login', util.response.fail('用户名密码错误'))
    }

    redisClient.smembers('room', (function (error, loginUsers) {
      if (error) throw error

      for (var i = 0; i < loginUsers.length; i++) {
        if (JSON.parse(loginUsers[i]).loginName === credential.loginName) {//该账号已经登陆了
          return void this.emit('login', util.response.fail('你的账号已经登录'))
        }
      }
      loginNameMapSocket[namePrefix + credential.loginName] = this

      var user = {}
      util.copyProperties(user, userInfo)
      user.sessions = JSON.parse(user.sessions)
      user.onlineUsers = []

      redisClient.sadd('room', JSON.stringify({
        loginName: user.loginName,
        img: user.img
      }))//加入聊天室

      var currentUserFullInfo = buildUserInfo(user.loginName)
      for (var key in loginNameMapSocket) {
        if (key === namePrefix + user.loginName) continue
        loginNameMapSocket[key].emit('notifyUserLogin', currentUserFullInfo || user)//广播，该用户上线了
      }

      // 从 hashStore 构建完整的在线用户信息
      loginUsers.forEach(function(loginUserStr) {
        var loginUser = JSON.parse(loginUserStr)
        var fullUserInfo = buildUserInfo(loginUser.loginName)
        if (fullUserInfo) {
          user.onlineUsers.push(fullUserInfo)
        } else {
          user.onlineUsers.push(loginUser)
        }
      })
      
      this.emit('login', util.response.ok(user))

    }).bind(this))
  }).bind(this))
}

function onSendMsg(message) {
  //把消息保存到message.from这个用户下
  redisClient.hgetall(message.from, (function (error, fromUserInfo) {
    if (error) throw error

    var sessions = JSON.parse(fromUserInfo.sessions),
      toSession,
      now = new Date()

    //查找fromUser下的所有会话中是否已经有了和toUser的会话
    for (var i = 0; i < sessions.length; i++) {
      if (sessions[i] && sessions[i].loginName === message.to) {
        toSession = sessions[i]
        break
      }
    }

    if (!toSession) {
      // 没有toUser的会话
      toSession = {
        loginName: message.to,
        img: fromUserInfo.img,
        messages: []
      }
      sessions.push(toSession)
    }

    toSession.messages.push({
      id: message.id,
      from: message.from,
      to: message.to,
      content: message.content,
      date: now,
      self: true
    })

    redisClient.hmset(message.from, 'sessions', JSON.stringify(sessions)) //保存到fromUser下

    //把消息保存到message.to这个用户下，并且通知message.to
    redisClient.hgetall(message.to, (function (error, toUserInfo) {
      if (error || !toUserInfo) return

      var sessions = JSON.parse(toUserInfo.sessions),
        fromSession,
        now = new Date()

      for (var i = 0; i < sessions.length; i++) {
        if (sessions[i] && sessions[i].loginName === message.from) {
          fromSession = sessions[i]
          break
        }
      }

      if (!fromSession) {
        fromSession = {
          loginName: message.from,
          img: toUserInfo.img,
          messages: []
        }
        sessions.push(fromSession)
      }

      var emitData = {
        id: message.id,
        from: message.from,
        to: message.to,
        content: message.content,
        date: now,
        self: false,
      }

      fromSession.messages.push(emitData)
      redisClient.hmset(message.to, 'sessions', JSON.stringify(sessions))//保存到toUser下
      var targetSocket = loginNameMapSocket[namePrefix + message.to]
      if (targetSocket) {
        targetSocket.emit('receiveMsg', emitData)//通知toUser（如果在线）
      }
    }).bind(this))
  }).bind(this))
}

function onUpdateUserInfo(userInfo) {
  var loginName = userInfo.loginName
  if (!loginName) return

  redisClient.hgetall(loginName, (function (error, existingUser) {
    if (error || !existingUser) return

    for (var key in userInfo) {
      if (key !== 'loginName' && userInfo.hasOwnProperty(key)) {
        existingUser[key] = userInfo[key]
      }
    }

    redisClient.hmset(loginName, existingUser)

    redisClient.smembers('room', (function (error, loginUsers) {
      if (error) throw error

      var updatedUser = {
        loginName: existingUser.loginName,
        img: existingUser.img,
        name: existingUser.name,
        birthday: existingUser.birthday,
        motto: existingUser.motto,
        createTime: existingUser.createTime
      }

      for (var i = 0; i < loginUsers.length; i++) {
        var userStr = loginUsers[i]
        var userObj = JSON.parse(userStr)
        if (userObj.loginName === loginName) {
          redisClient.srem('room', userStr)
          redisClient.sadd('room', JSON.stringify(updatedUser))
          break
        }
      }

      for (var key in loginNameMapSocket) {
        if (key === namePrefix + loginName) {
          loginNameMapSocket[key].emit('userInfoUpdated', {
            user: updatedUser,
            isSelf: true
          })
        } else {
          loginNameMapSocket[key].emit('userInfoUpdated', {
            user: updatedUser,
            isSelf: false
          })
        }
      }
    }).bind(this))
  }).bind(this))
}

function onSendCommunityMsg(message) {
  var now = new Date()
  var fromUserInfo = buildUserInfo(message.from)
  var mentions = extractMentions(message.content)
  
  var communityMessage = {
    id: message.id,
    from: message.from,
    fromName: fromUserInfo ? fromUserInfo.name || message.from : message.from,
    fromImg: fromUserInfo ? fromUserInfo.img : defaultPhoto,
    content: message.content,
    date: now,
    mentions: mentions,
    type: 'community'
  }
  
  communityMessages.push(communityMessage)
  
  io.emit('receiveCommunityMsg', communityMessage)
  
  if (mentions.length > 0) {
    notifyMentionedUsers(mentions, communityMessage)
  }
}

function onSendTopic(message) {
  var now = new Date()
  var fromUserInfo = buildUserInfo(message.from)
  var mentions = extractMentions(message.content)
  
  var topic = {
    id: nextTopicId++,
    from: message.from,
    fromName: fromUserInfo ? fromUserInfo.name || message.from : message.from,
    fromImg: fromUserInfo ? fromUserInfo.img : defaultPhoto,
    title: message.title,
    content: message.content,
    date: now,
    mentions: mentions,
    replies: [],
    type: 'topic'
  }
  
  topics.unshift(topic)
  
  io.emit('receiveTopic', topic)
  
  if (mentions.length > 0) {
    notifyMentionedUsers(mentions, topic)
  }
}

function onSendTopicReply(message) {
  var now = new Date()
  var fromUserInfo = buildUserInfo(message.from)
  var mentions = extractMentions(message.content)
  
  var topicId = message.topicId
  var topic = null
  
  for (var i = 0; i < topics.length; i++) {
    if (topics[i].id === topicId) {
      topic = topics[i]
      break
    }
  }
  
  if (!topic) {
    return
  }
  
  var reply = {
    id: message.id,
    from: message.from,
    fromName: fromUserInfo ? fromUserInfo.name || message.from : message.from,
    fromImg: fromUserInfo ? fromUserInfo.img : defaultPhoto,
    content: message.content,
    date: now,
    mentions: mentions
  }
  
  topic.replies.push(reply)
  
  var replyWithTopic = {
    ...reply,
    topicId: topicId,
    topicTitle: topic.title
  }
  
  io.emit('receiveTopicReply', replyWithTopic)
  
  if (mentions.length > 0) {
    notifyMentionedUsers(mentions, replyWithTopic)
  }
}

function onGetCommunityMessages() {
  this.emit('communityMessages', communityMessages.slice(-50))
}

function onGetTopics() {
  this.emit('topicsList', topics.map(function(topic) {
    return {
      id: topic.id,
      from: topic.from,
      fromName: topic.fromName,
      fromImg: topic.fromImg,
      title: topic.title,
      content: topic.content,
      date: topic.date,
      replyCount: topic.replies.length,
      type: 'topic'
    }
  }))
}

function onGetTopicDetail(message) {
  var topicId = message.topicId
  var topic = null
  
  for (var i = 0; i < topics.length; i++) {
    if (topics[i].id === topicId) {
      topic = topics[i]
      break
    }
  }
  
  if (topic) {
    this.emit('topicDetail', {
      id: topic.id,
      from: topic.from,
      fromName: topic.fromName,
      fromImg: topic.fromImg,
      title: topic.title,
      content: topic.content,
      date: topic.date,
      replies: topic.replies
    })
  }
}

http.listen(3000, function () {
  console.log('listening on *:3000');
});

