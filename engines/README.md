# Editor export • 에디터 연동

시전자 기준 좌표와 반경만 추출합니다. Visual은 디자이너가 지정한 시각 범위, Damage는 실제 공격에 사용하는 충돌체입니다. 기존 게임의 물리에 영향을 주지 않도록 시각 범위 표시는 충돌을 끄거나 별도 테스트 장면에서 설정하세요. 회전이나 왜곡 없이 균일한 스케일을 사용하세요.

Geometry only. Work in a test scene or disable collision on the visual marker. Use uniform scale, no shear or out-of-plane rotation. Use a single shape per role. Confirm the gameplay code actually uses the damage collider. Values are in world units.

### Unity 6

1. [SkillJudgeExport.cs](unity/SkillJudgeExport.cs)를 프로젝트의 Assets/Editor 폴더로 복사합니다.
2. 시전자 바로 아래에 Visual과 Damage를 두고 각각 CircleCollider2D를 설정합니다.
3. 시전자를 선택하고 **Tools → SkillJudge → Export selected attack**으로 저장합니다.

Copy to Assets/Editor. Give the selected caster two direct children named Visual and Damage with CircleCollider2D components. Export via Tools → SkillJudge. The XY snapshot includes collider offsets.

### Godot 4

1. [skilljudge_export.gd](godot/skilljudge_export.gd)를 프로젝트에 복사합니다.
2. Area2D 루트 바로 아래에 Visual과 Damage라는 CollisionShape2D를 두고 각각 CircleShape2D를 지정합니다.
3. 장면을 열고 스크립트 편집기에서 해당 스크립트를 실행합니다. 출력창에 저장 경로가 나옵니다.

Open the attack scene with an Area2D root. Its direct Visual and Damage children must be CollisionShape2D nodes with CircleShape2D resources. Run the EditorScript from the Script editor (File → Run). Check Output for the user:// path. The exporter flips Godot Y to positive-up.

### Unreal Engine 5.8 / Paper2D

1. Python Editor Script Plugin을 활성화합니다. XZ 평면을 사용하는 공격 액터에 Sphere Collision 두 개를 두고 Component Tags에 각각 Visual과 Damage를 넣습니다.
2. 레벨에서 액터 한 개를 선택하고 **Execute Python Script**로 [skilljudge_export.py](unreal/skilljudge_export.py)를 실행합니다. 프로젝트 Saved 폴더에 저장됩니다.

Enable Python Editor Script Plugin. Use two Sphere Components on one level actor with Component Tags Visual and Damage. Their centers must share the actor's Y. Select the actor and execute the Python script in the editor. Look under Saved for SkillJudge-*.json. For unattended editor scripts, import the module and call export_actor(actor) with an explicit actor. Uses X/Z in centimeters.

### Review

Open the export in index.html. All exporters set draft=true. Replace timing defaults, tolerances and hitsMs with design targets and measurements. If testing the opposite pose, copy its damage object into mirror in the original JSON. Verify the evidence before clearing draft. Save separately and run the CLI scan.

시간과 타격 횟수는 예시 값입니다. 실제 측정값을 채우고 반대 방향으로 내보낸 파일의 damage를 원본의 mirror에 복사하면 반전 검사도 가능합니다. 확인 후 초안을 해제하고 별도 파일로 저장하세요.
