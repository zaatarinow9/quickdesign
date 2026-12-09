Pod::Spec.new do |s|
  s.name           = 'QsWifi'
  s.version        = '1.0.0'
  s.summary        = 'Join the QuickScreen box hotspot'
  s.description    = 'Joins a Wi-Fi hotspot with NEHotspotConfiguration for the QuickScreen setup.'
  s.author         = 'QuickDesign'
  s.homepage       = 'https://quickdesign24.de'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'NetworkExtension'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
  s.source_files   = '**/*.{h,m,swift}'
end
