// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "../src/ReportRegistry.sol";
contract ReportRegistryTest {
    function testRegister() public { ReportRegistry r=new ReportRegistry(); bytes32 h=keccak256("report"); r.register(h); require(r.registeredAt(address(this),h)==block.timestamp); }
    function testRejectEmpty() public { ReportRegistry r=new ReportRegistry(); (bool ok,)=address(r).call(abi.encodeCall(r.register,(bytes32(0)))); require(!ok); }
    function testRejectDuplicate() public { ReportRegistry r=new ReportRegistry();bytes32 h=keccak256("report"); r.register(h);(bool ok,)=address(r).call(abi.encodeCall(r.register,(h)));require(!ok); }
}
