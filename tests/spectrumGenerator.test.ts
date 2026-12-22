import { describe, test, mock } from 'node:test'
import assert from 'node:assert/strict'
import {
  generateMockSpectrum,
  generateMockWaveform,
  getRainbowColor,
  smoothTransition,
} from '../src/utils/spectrumGenerator.ts'

// 零新依赖单测：node:test + Node >= 22.18 的类型剥离直接运行 TS。
// spectrumGenerator 是无导入的纯函数模块，适合这种跑法；
// 若以后它引入需要转译的语法/别名导入，再考虑引入 vitest。

function assertClose(actual: number[], expected: number[], epsilon = 1e-12) {
  assert.equal(actual.length, expected.length)
  actual.forEach((value, i) => {
    assert.ok(
      Math.abs(value - expected[i]) < epsilon,
      `index ${i}: expected ${expected[i]}, got ${value}`,
    )
  })
}

describe('getRainbowColor', () => {
  test('按 index/total 映射到 0-360 色相', () => {
    assert.equal(getRainbowColor(0, 10), 'hsl(0, 100%, 60%)')
    assert.equal(getRainbowColor(5, 10), 'hsl(180, 100%, 60%)')
    assert.equal(getRainbowColor(10, 10), 'hsl(360, 100%, 60%)')
    assert.equal(getRainbowColor(1, 4), 'hsl(90, 100%, 60%)')
  })
})

describe('smoothTransition', () => {
  test('factor=0 保持当前值，factor=1 到达目标值', () => {
    assert.deepEqual(smoothTransition([0, 1], [1, 0], 0), [0, 1])
    assert.deepEqual(smoothTransition([0, 1], [1, 0], 1), [1, 0])
  })

  test('factor=0.5 取中点', () => {
    assert.deepEqual(smoothTransition([0, 2], [1, 4], 0.5), [0.5, 3])
  })

  test('空数组返回空数组，且不修改入参', () => {
    assert.deepEqual(smoothTransition([], [], 0.3), [])
    const current = [0.2, 0.4]
    const target = [0.6, 0.8]
    smoothTransition(current, target, 0.5)
    assert.deepEqual(current, [0.2, 0.4])
    assert.deepEqual(target, [0.6, 0.8])
  })
})

describe('generateMockSpectrum', () => {
  test('返回指定长度，length=0 返回空数组', () => {
    assert.equal(generateMockSpectrum(64, 1000).length, 64)
    assert.deepEqual(generateMockSpectrum(0, 1000), [])
  })

  test('所有值都钳制在 [0, 1]', () => {
    for (let time = 0; time < 10000; time += 137) {
      for (const value of generateMockSpectrum(128, time)) {
        assert.ok(value >= 0 && value <= 1, `value ${value} out of [0, 1]`)
      }
    }
  })

  test('固定 Math.random=0、time=0 时等于 base 公式', () => {
    const random = mock.method(Math, 'random', () => 0)
    try {
      // time=0 时 wave 项为 0、noise 为 0，value = sin(i * 0.1) * 0.3 + 0.5
      const expected = [0, 1, 2, 3].map((i) => Math.sin(i * 0.1) * 0.3 + 0.5)
      assertClose(generateMockSpectrum(4, 0), expected)
    } finally {
      random.mock.restore()
    }
  })
})

describe('generateMockWaveform', () => {
  test('返回指定长度，length=0 返回空数组', () => {
    assert.equal(generateMockWaveform(64, 1000).length, 64)
    assert.deepEqual(generateMockWaveform(0, 1000), [])
  })

  test('所有值都钳制在 [-1, 1]', () => {
    for (let time = 0; time < 10000; time += 137) {
      for (const value of generateMockWaveform(128, time)) {
        assert.ok(value >= -1 && value <= 1, `value ${value} out of [-1, 1]`)
      }
    }
  })

  test('固定 Math.random=0.5、time=0 时等于 base+wave 公式', () => {
    const random = mock.method(Math, 'random', () => 0.5)
    try {
      // random=0.5 时 noise 为 0；time=0 时
      // value = sin(angle) * 0.5 + sin(angle * 3) * 0.2，angle = i/length * 2π
      const length = 8
      const expected = Array.from({ length }, (_, i) => {
        const angle = (i / length) * Math.PI * 2
        return Math.sin(angle) * 0.5 + Math.sin(angle * 3) * 0.2
      })
      assertClose(generateMockWaveform(length, 0), expected)
    } finally {
      random.mock.restore()
    }
  })
})
