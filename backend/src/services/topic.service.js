const topicModel = require('../models/topic.model')
const { MIN_PUBLISHED_TO_PRACTICE } = require('../utils/constants')

function listTopics() {
  return topicModel.findTopicsWithPublished(MIN_PUBLISHED_TO_PRACTICE)
}

module.exports = { listTopics }
