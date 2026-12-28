import React from 'react'
const sections = [
  '品牌视觉',
  '语言系统',
  '首页模块',
  '导航系统',
  'DNA 主视觉',
  '文献库',
  '阅读器',
  '搜索引擎',
  '收藏系统',
  '专业词典',
  '页脚及友情链接',
  'SEO 及部署',
]
export default function ConfigFields({ raw, onChange }) {
  let config
  try {
    config = JSON.parse(raw)
  } catch {
    return null
  }
  if (!config || typeof config !== 'object' || Array.isArray(config))
    return null
  function change(group, key, value) {
    onChange(
      JSON.stringify(
        { ...config, [group]: { ...config[group], [key]: value } },
        null,
        2,
      ),
    )
  }
  return (
    <div className="fields">
      {Object.entries(config).map(([group, fields], i) => (
        <fieldset key={group}>
          <legend>{sections[i] || group}</legend>
          {Object.entries(fields || {}).map(([key, val]) => (
            <label key={key}>
              {key}
              {typeof val === 'boolean' ? (
                <input
                  type="checkbox"
                  checked={val}
                  onChange={(e) => change(group, key, e.target.checked)}
                />
              ) : (
                <input
                  type={typeof val === 'number' ? 'number' : 'text'}
                  value={Array.isArray(val) ? val.join(',') : String(val)}
                  onChange={(e) =>
                    change(
                      group,
                      key,
                      typeof val === 'number'
                        ? Number(e.target.value)
                        : Array.isArray(val)
                          ? e.target.value.split(',').map((x) => x.trim())
                          : e.target.value,
                    )
                  }
                />
              )}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  )
}
