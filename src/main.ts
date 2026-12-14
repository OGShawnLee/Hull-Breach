import './ui/style.css'
import { Engine } from './core/Engine'
import { meridian } from './world/LevelTypes'

new Engine(document.getElementById('game')!, meridian)
