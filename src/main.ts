import './ui/style.css'
import { Engine } from './core/Engine'
import { level01 } from './world/Level01'

new Engine(document.getElementById('game')!, level01)
